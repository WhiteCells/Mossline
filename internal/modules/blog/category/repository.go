package category

import (
	"context"

	"gorm.io/gorm"

	"mossline/internal/modules/blog"
	"mossline/internal/platform/apperr"
	"mossline/internal/platform/database"
)

const categoryColumns = `id, name, slug, description, parent_id, sort_order AS sort,
	status = 'active' AS activate, created_at, updated_at,
	(SELECT COUNT(*) FROM posts p WHERE p.category_id = categories.id AND p.deleted_at IS NULL) AS post_count`

// List 查询分页分类并统计未删除文章数量，公开读取仅返回启用分类
func (s *Service) List(ctx context.Context, opt ListQuery) ([]Category, int64, error) {
	query := blog.Filter(s.db.WithContext(ctx).Model(&CategoryRecord{}), opt.Admin, opt.Status, opt.Search)
	order := database.OrderBy(opt.Sort, opt.Order, "sort_order", map[string]string{
		"name": "name", "sort": "sort_order", "created_at": "created_at", "updated_at": "updated_at",
	})
	return database.Page[Category](query.Select(categoryColumns).Order(order), opt.Page, opt.Size)
}

func (s *Service) Get(ctx context.Context, id uint64, admin bool) (Category, error) {
	query := s.db.WithContext(ctx).Model(&CategoryRecord{}).Select(categoryColumns)
	if !admin {
		query = query.Where("status = ?", "active")
	}
	var item Category
	err := query.Take(&item, id).Error
	return item, database.Classify(err)
}

// checkParent 父分类必须存在且不能是当前分类的后代
func (s *Service) checkParent(ctx context.Context, id, parent uint64) error {
	db := s.db.WithContext(ctx)
	var count int64
	if err := db.Model(&CategoryRecord{}).Where("id = ?", parent).Count(&count).Error; err != nil {
		return err
	}
	if count == 0 {
		return apperr.ErrInvalid
	}
	if id == 0 {
		return nil
	}
	var createsCycle bool
	err := db.Raw(`WITH RECURSIVE descendants AS (
		SELECT id FROM categories WHERE parent_id = ? AND deleted_at IS NULL
		UNION ALL
		SELECT c.id FROM categories c JOIN descendants d ON c.parent_id = d.id WHERE c.deleted_at IS NULL
	) SELECT EXISTS(SELECT 1 FROM descendants WHERE id = ?)`, id, parent).Scan(&createsCycle).Error
	if err != nil {
		return err
	}
	if createsCycle {
		return apperr.ErrInvalid
	}
	return nil
}

func (s *Service) store(ctx context.Context, item Category) (uint64, error) {
	record := CategoryRecord{
		ID: item.ID, ParentID: item.ParentID, Name: item.Name, Slug: item.Slug,
		Description: database.NullableString(item.Description), SortOrder: item.Sort, Status: blog.StatusValue(item.Activate),
	}
	db := s.db.WithContext(ctx)
	if record.ID == 0 {
		err := db.Create(&record).Error
		return record.ID, database.Classify(err)
	}
	// 显式选择字段，允许清空父分类、说明和排序值
	result := db.Select("parent_id", "name", "slug", "description", "sort_order", "status").Updates(&record)
	return record.ID, database.RequireChange(result)
}

func (s *Service) SetStatus(ctx context.Context, id uint64, active bool) (Category, error) {
	result := s.db.WithContext(ctx).Model(&CategoryRecord{}).Where("id = ?", id).Update("status", blog.StatusValue(active))
	if err := database.RequireChange(result); err != nil {
		return Category{}, err
	}
	return s.Get(ctx, id, true)
}

func remove(tx *gorm.DB, id uint64) error {
	var used bool
	err := tx.Raw(`SELECT EXISTS(SELECT 1 FROM posts WHERE category_id = ? AND deleted_at IS NULL)
		OR EXISTS(SELECT 1 FROM categories WHERE parent_id = ? AND deleted_at IS NULL)`, id, id).Scan(&used).Error
	if err != nil {
		return err
	}
	if used {
		return apperr.ErrReferenced
	}
	return tx.Delete(&CategoryRecord{}, id).Error
}
