// post 管理文章发布、分类与标签关联和附件引用
package post

import (
	"context"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"gorm.io/gorm"

	"mossline/internal/modules/attachment"
	"mossline/internal/modules/blog"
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

// List 查询前触发到期发布，公开列表不返回正文
func (s *Service) List(ctx context.Context, opt ListQuery) ([]Post, int64, error) {
	if err := s.publishDue(ctx); err != nil {
		return nil, 0, err
	}
	if opt.Admin && opt.Status != "" && !validStatus(opt.Status) {
		return nil, 0, apperr.ErrInvalid
	}
	items, total, err := s.queryPosts(ctx, opt)
	if err != nil {
		return nil, 0, err
	}
	byID := make(map[uint64]*Post, len(items))
	for i := range items {
		if !opt.Admin {
			items[i].Content = ""
		}
		byID[items[i].ID] = &items[i]
	}
	if err := s.loadTags(ctx, byID); err != nil {
		return nil, 0, err
	}
	return items, total, nil
}

// Get 管理端按数字 ID 获取文章，公开端按固定链接查询并计入浏览次数
func (s *Service) Get(ctx context.Context, identifier string, admin bool) (Post, error) {
	if err := s.publishDue(ctx); err != nil {
		return Post{}, err
	}
	var id uint64
	if admin {
		parsed, err := strconv.ParseUint(identifier, 10, 64)
		if err != nil || parsed == 0 {
			return Post{}, apperr.ErrInvalid
		}
		id = parsed
	}
	item, err := s.find(ctx, id, identifier)
	if err != nil {
		return Post{}, err
	}
	if err := s.loadTags(ctx, map[uint64]*Post{item.ID: &item}); err != nil {
		return Post{}, err
	}
	if !admin {
		if err := s.countView(ctx, item.ID); err != nil {
			return Post{}, err
		}
		item.ViewCount++
	}
	return item, nil
}

func validStatus(status string) bool {
	switch status {
	case "draft", "published", "scheduled", "offline":
		return true
	}
	return false
}

// normalizePostPublishedAt 立即发布不能使用未来时间，定时发布必须提供未来时间
func normalizePostPublishedAt(status string, publishedAt *time.Time, now time.Time) (*time.Time, error) {
	now = now.UTC()
	switch status {
	case "published":
		if publishedAt == nil || publishedAt.After(now) {
			return &now, nil
		}
	case "scheduled":
		if publishedAt == nil || !publishedAt.After(now) {
			return nil, apperr.ErrInvalid
		}
	}
	return publishedAt, nil
}

// postValues 已完成校验的文章写入字段，关联数据只保存 ID
type postValues struct {
	title, slug, desc, cover     string
	content, contentType, status string
	seoTitle, seoDescription     string
	isTop                        bool
	publishedAt                  *time.Time
	categoryID                   *uint64
	tagIDs                       []uint64
}

func valueOr[T any](value *T, fallback T) T {
	if value == nil {
		return fallback
	}
	return *value
}

// prepare 保留部分更新时省略的字段，空字符串分类和空标签列表表示解除关联
func (s *Service) prepare(existing Post, req PostInput, now time.Time) (postValues, error) {
	title := valueOr(req.Title, existing.Title)
	v := postValues{
		title:          strings.TrimSpace(title),
		slug:           strings.TrimSpace(valueOr(req.Slug, existing.Slug)),
		desc:           valueOr(req.Desc, existing.Desc),
		cover:          valueOr(req.Cover, existing.Cover),
		content:        valueOr(req.Content, existing.Content),
		contentType:    valueOr(req.ContentType, existing.ContentType),
		status:         valueOr(req.Status, existing.Status),
		isTop:          valueOr(req.IsTop, existing.IsTop),
		seoTitle:       valueOr(req.SEOTitle, existing.SEOTitle),
		seoDescription: valueOr(req.SEODescription, existing.SEODescription),
		publishedAt:    existing.PublishedAt,
	}
	if v.title == "" || utf8.RuneCountInString(title) > 120 || !blog.ValidSlug(v.slug) || strings.TrimSpace(v.content) == "" ||
		!validStatus(v.status) || (v.contentType != "markdown" && v.contentType != "html") {
		return postValues{}, apperr.ErrInvalid
	}
	var err error
	if req.PublishedAt != nil {
		v.publishedAt, err = input.Date(req.PublishedAt, s.location)
		if err != nil {
			return postValues{}, err
		}
	}
	v.publishedAt, err = normalizePostPublishedAt(v.status, v.publishedAt, now)
	if err != nil {
		return postValues{}, err
	}
	if req.CategoryID != nil {
		v.categoryID, err = input.OptionalID(req.CategoryID)
		if err != nil {
			return postValues{}, err
		}
	} else if existing.Category != nil {
		v.categoryID = &existing.Category.ID
	}
	if req.TagIDs != nil {
		v.tagIDs, err = input.IDs(req.TagIDs)
		if err != nil {
			return postValues{}, err
		}
	} else {
		for _, t := range existing.Tags {
			v.tagIDs = append(v.tagIDs, t.ID)
		}
	}
	return v, nil
}

// Save 在同一事务中校验关联、写入文章和标签，并同步正文和封面的附件引用
func (s *Service) Save(ctx context.Context, id, authorID uint64, req PostInput) (Post, error) {
	existing := Post{Status: "draft", ContentType: "markdown"}
	if id != 0 {
		var err error
		existing, err = s.Get(ctx, strconv.FormatUint(id, 10), true)
		if err != nil {
			return Post{}, err
		}
	}
	now := time.Now().UTC()
	values, err := s.prepare(existing, req, now)
	if err != nil {
		return Post{}, err
	}
	err = s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := checkRelations(tx, values); err != nil {
			return err
		}
		savedID, err := store(tx, id, authorID, values, now)
		if err != nil {
			return err
		}
		id = savedID
		if err := replaceTags(tx, id, values.tagIDs, now); err != nil {
			return err
		}
		body := values.content + "\n" + values.cover
		return attachment.SyncReferences(ctx, tx, "post", id, req.AttachmentRelationKey, values.title, body)
	})
	if err != nil {
		return Post{}, err
	}
	return s.Get(ctx, strconv.FormatUint(id, 10), true)
}

// SetStatus 批量发布时把缺失或未来的发布时间改为当前时间
func (s *Service) SetStatus(ctx context.Context, ids []uint64, status string) error {
	if len(ids) == 0 || !validStatus(status) {
		return apperr.ErrInvalid
	}
	return s.updateStatus(ctx, ids, status)
}

// Delete 在同一事务中清除附件引用并软删除文章，保留附件文件
func (s *Service) Delete(ctx context.Context, ids []uint64) error {
	if len(ids) == 0 {
		return apperr.ErrInvalid
	}
	return s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		for _, id := range ids {
			if err := attachment.ClearReferences(ctx, tx, "post", id); err != nil {
				return err
			}
		}
		return tx.Delete(&PostRecord{}, ids).Error
	})
}
