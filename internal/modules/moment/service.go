// moment 管理动态、发布状态和可见性
package moment

import (
	"context"
	"strconv"
	"strings"
	"time"

	"gorm.io/gorm"

	"mossline/internal/modules/attachment"
	"mossline/internal/platform/apperr"
	"mossline/internal/platform/input"
)

type Service struct {
	db         *gorm.DB
	location   *time.Location
	publishDue func(context.Context) error
}

func NewService(db *gorm.DB, location *time.Location, publishDue func(context.Context) error) *Service {
	if publishDue == nil {
		publishDue = func(ctx context.Context) error { return PublishDue(ctx, db, time.Now().UTC()) }
	}
	return &Service{db: db, location: location, publishDue: publishDue}
}

// List 先触发到期发布，再按当前页的动态 ID 批量加载附件
func (s *Service) List(ctx context.Context, opt ListQuery) ([]Moment, int64, error) {
	if err := s.publishDue(ctx); err != nil {
		return nil, 0, err
	}
	if opt.Admin && opt.Status != "" && !validStatus(opt.Status) {
		return nil, 0, apperr.ErrInvalid
	}
	items, total, err := s.queryMoments(ctx, opt)
	if err != nil {
		return nil, 0, err
	}
	ids := make([]uint64, len(items))
	for i := range items {
		ids[i] = items[i].ID
	}
	files, err := attachment.ListByOwners(ctx, s.db, "moment", ids)
	if err != nil {
		return nil, 0, err
	}
	for i := range items {
		items[i].Attachments = files[items[i].ID]
	}
	return items, total, nil
}

// Get 读取动态及附件，管理员和编辑者可读取未发布或非公开动态
func (s *Service) Get(ctx context.Context, id uint64, admin bool) (Moment, error) {
	if err := s.publishDue(ctx); err != nil {
		return Moment{}, err
	}
	item, err := s.queryMoment(ctx, id, admin)
	if err != nil {
		return Moment{}, err
	}
	item.Attachments, err = attachment.ListByOwner(ctx, s.db, "moment", id)
	return item, err
}

func validStatus(status string) bool {
	switch status {
	case "draft", "published", "scheduled", "offline":
		return true
	}
	return false
}

// mergeInput 仅补全省略字段，显式传入的空字符串仍由保存规则处理
func mergeInput(existing Moment, req MomentInput) MomentInput {
	if req.Content == nil {
		req.Content = &existing.Content
	}
	if req.Status == nil {
		req.Status = &existing.Status
	}
	if req.Visibility == nil {
		req.Visibility = &existing.Visibility
	}
	if req.PublishedAt == nil && existing.PublishedAt != nil {
		value := existing.PublishedAt.Format(time.RFC3339Nano)
		req.PublishedAt = &value
	}
	return req
}

// prepareMoment 校验动态内容和可见性。定时发布必须指定未来时间，直接发布只补全缺失的时间
func prepareMoment(req MomentInput, location *time.Location, now time.Time) (Moment, error) {
	if req.Content == nil || strings.TrimSpace(*req.Content) == "" {
		return Moment{}, apperr.ErrInvalid
	}
	item := Moment{Content: *req.Content, Status: "draft", Visibility: "public"}
	if req.Status != nil {
		item.Status = *req.Status
	}
	if !validStatus(item.Status) {
		return Moment{}, apperr.ErrInvalid
	}
	if req.Visibility != nil {
		item.Visibility = *req.Visibility
	}
	switch item.Visibility {
	case "public", "private", "unlisted":
	default:
		return Moment{}, apperr.ErrInvalid
	}
	published, err := input.Date(req.PublishedAt, location)
	if err != nil {
		return Moment{}, err
	}
	if item.Status == "published" && published == nil {
		published = &now
	}
	if item.Status == "scheduled" && (published == nil || !published.After(now)) {
		return Moment{}, apperr.ErrInvalid
	}
	item.PublishedAt = published
	return item, nil
}

// Save 创建或合并更新动态，在同一事务中同步附件引用
func (s *Service) Save(ctx context.Context, id, userID uint64, req MomentInput) (Moment, error) {
	if id > 0 {
		existing, err := s.Get(ctx, id, true)
		if err != nil {
			return Moment{}, err
		}
		req = mergeInput(existing, req)
	}
	now := time.Now().UTC()
	item, err := prepareMoment(req, s.location, now)
	if err != nil {
		return Moment{}, err
	}
	item.ID = id
	err = s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		savedID, err := store(tx, userID, item, now)
		if err != nil {
			return err
		}
		item.ID = savedID
		title := "动态 #" + strconv.FormatUint(savedID, 10)
		return attachment.SyncReferences(ctx, tx, "moment", savedID, req.AttachmentRelationKey, title, item.Content)
	})
	if err != nil {
		return Moment{}, err
	}
	return s.Get(ctx, item.ID, true)
}

// Delete 在同一事务中清除附件引用并软删除动态，保留附件文件
func (s *Service) Delete(ctx context.Context, ids []uint64) error {
	if len(ids) == 0 {
		return apperr.ErrInvalid
	}
	return s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		for _, id := range ids {
			if err := attachment.ClearReferences(ctx, tx, "moment", id); err != nil {
				return err
			}
		}
		return tx.Delete(&MomentRecord{}, ids).Error
	})
}
