package category

import (
	"context"
	"strings"

	"gorm.io/gorm"

	"mossline/internal/modules/blog"
	"mossline/internal/platform/apperr"
	"mossline/internal/platform/input"
)

type Service struct{ db *gorm.DB }

func NewService(db *gorm.DB) *Service { return &Service{db: db} }

func (s *Service) Save(ctx context.Context, id uint64, req CategoryInput) (Category, error) {
	if req.Name == nil || strings.TrimSpace(*req.Name) == "" || req.Slug == nil || !blog.ValidSlug(*req.Slug) {
		return Category{}, apperr.ErrInvalid
	}
	item := Category{ID: id, Name: strings.TrimSpace(*req.Name), Slug: strings.TrimSpace(*req.Slug), Activate: req.Activate == nil || *req.Activate}
	if req.Description != nil {
		item.Description = *req.Description
	}
	if req.Sort != nil {
		item.Sort = *req.Sort
	}
	parent, err := input.OptionalID(req.ParentID)
	if err != nil {
		return Category{}, err
	}
	if parent != nil {
		if *parent == id {
			return Category{}, apperr.ErrInvalid
		}
		if err := s.checkParent(ctx, id, *parent); err != nil {
			return Category{}, err
		}
		item.ParentID = parent
	}
	savedID, err := s.store(ctx, item)
	if err != nil {
		return Category{}, err
	}
	return s.Get(ctx, savedID, true)
}

// Delete 在事务中软删除分类，被文章或子分类引用时拒绝整次操作
func (s *Service) Delete(ctx context.Context, ids []uint64) error {
	if len(ids) == 0 {
		return apperr.ErrInvalid
	}
	return s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		for _, id := range ids {
			if err := remove(tx, id); err != nil {
				return err
			}
		}
		return nil
	})
}
