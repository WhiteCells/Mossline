package tag

import (
	"context"
	"strings"

	"gorm.io/gorm"

	"mossline/internal/modules/blog"
	"mossline/internal/platform/apperr"
)

type Service struct{ db *gorm.DB }

func NewService(db *gorm.DB) *Service { return &Service{db: db} }

func (s *Service) Save(ctx context.Context, id uint64, req TagInput) (Tag, error) {
	if req.Name == nil || strings.TrimSpace(*req.Name) == "" || req.Slug == nil || !blog.ValidSlug(*req.Slug) {
		return Tag{}, apperr.ErrInvalid
	}
	item := Tag{ID: id, Name: strings.TrimSpace(*req.Name), Slug: strings.TrimSpace(*req.Slug), Activate: req.Activate == nil || *req.Activate}
	if req.Description != nil {
		item.Description = *req.Description
	}
	savedID, err := s.store(ctx, item)
	if err != nil {
		return Tag{}, err
	}
	return s.Get(ctx, savedID, true)
}

// Delete 在同一事务中解除文章关联并软删除标签
func (s *Service) Delete(ctx context.Context, ids []uint64) error {
	if len(ids) == 0 {
		return apperr.ErrInvalid
	}
	return s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Where("tag_id IN ?", ids).Delete(&blog.PostTagRecord{}).Error; err != nil {
			return err
		}
		return tx.Delete(&TagRecord{}, ids).Error
	})
}
