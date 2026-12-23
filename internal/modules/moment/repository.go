package moment

import (
	"context"
	"time"

	"gorm.io/gorm"

	"mossline/internal/platform/apperr"
	"mossline/internal/platform/database"
)

func (s *Service) moments(ctx context.Context, admin bool) *gorm.DB {
	query := s.db.WithContext(ctx).Model(&MomentRecord{})
	if !admin {
		query = query.Where("status = 'published' AND visibility = 'public' AND published_at <= NOW(6)")
	}
	return query
}

func (s *Service) queryMoments(ctx context.Context, opt ListQuery) ([]Moment, int64, error) {
	query := s.moments(ctx, opt.Admin)
	if opt.Admin && opt.Status != "" {
		query = query.Where("status = ?", opt.Status)
	}
	if opt.Search != "" {
		query = query.Where("content LIKE ?", "%"+opt.Search+"%")
	}
	order := database.OrderBy(opt.Sort, opt.Order, "published_at", map[string]string{
		"status": "status", "published_at": "published_at", "created_at": "created_at", "updated_at": "updated_at",
	})
	return database.Page[Moment](query.Order(order), opt.Page, opt.Size)
}

func (s *Service) queryMoment(ctx context.Context, id uint64, admin bool) (Moment, error) {
	var item Moment
	err := s.moments(ctx, admin).Take(&item, id).Error
	return item, database.Classify(err)
}

func store(tx *gorm.DB, userID uint64, item Moment, now time.Time) (uint64, error) {
	record := MomentRecord{
		ID: item.ID, UserID: userID, Content: item.Content, Status: item.Status, Visibility: item.Visibility,
		PublishedAt: item.PublishedAt, CreatedAt: now, UpdatedAt: now,
	}
	if record.ID == 0 {
		err := tx.Create(&record).Error
		return record.ID, database.Classify(err)
	}
	// 更新时保留原作者，并允许显式清空发布时间
	result := tx.Model(&record).Select("content", "status", "visibility", "published_at", "updated_at").Updates(&record)
	return record.ID, database.RequireChange(result)
}

// SetStatus 批量修改状态，发布时保留已有的发布时间
func (s *Service) SetStatus(ctx context.Context, ids []uint64, status string) error {
	if len(ids) == 0 || !validStatus(status) {
		return apperr.ErrInvalid
	}
	changes := map[string]any{"status": status}
	if status == "published" {
		changes["published_at"] = gorm.Expr("COALESCE(published_at, NOW(6))")
	}
	return s.db.WithContext(ctx).Model(&MomentRecord{}).Where("id IN ?", ids).Updates(changes).Error
}

// PublishDue 按应用传入的统一时间将到期的定时动态转为已发布
func PublishDue(ctx context.Context, db *gorm.DB, now time.Time) error {
	return db.WithContext(ctx).Model(&MomentRecord{}).
		Where("status = 'scheduled' AND published_at <= ?", now).
		UpdateColumn("status", "published").Error
}
