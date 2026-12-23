package tag

import (
	"context"

	"mossline/internal/modules/blog"
	"mossline/internal/platform/database"
)

const tagColumns = `id, name, slug, description, status = 'active' AS activate, created_at, updated_at,
	(SELECT COUNT(*) FROM post_tags pt JOIN posts p ON p.id = pt.post_id AND p.deleted_at IS NULL
		WHERE pt.tag_id = tags.id) AS post_count`

// List 查询分页标签及未删除文章的关联数量，公开读取仅返回启用标签
func (s *Service) List(ctx context.Context, opt ListQuery) ([]Tag, int64, error) {
	query := blog.Filter(s.db.WithContext(ctx).Model(&TagRecord{}), opt.Admin, opt.Status, opt.Search)
	order := database.OrderBy(opt.Sort, opt.Order, "created_at", map[string]string{
		"name": "name", "created_at": "created_at", "updated_at": "updated_at",
	})
	return database.Page[Tag](query.Select(tagColumns).Order(order), opt.Page, opt.Size)
}

func (s *Service) Get(ctx context.Context, id uint64, admin bool) (Tag, error) {
	query := s.db.WithContext(ctx).Model(&TagRecord{}).Select(tagColumns)
	if !admin {
		query = query.Where("status = ?", "active")
	}
	var item Tag
	err := query.Take(&item, id).Error
	return item, database.Classify(err)
}

func (s *Service) store(ctx context.Context, item Tag) (uint64, error) {
	record := TagRecord{
		ID: item.ID, Name: item.Name, Slug: item.Slug,
		Description: database.NullableString(item.Description), Status: blog.StatusValue(item.Activate),
	}
	db := s.db.WithContext(ctx)
	if record.ID == 0 {
		err := db.Create(&record).Error
		return record.ID, database.Classify(err)
	}
	result := db.Select("name", "slug", "description", "status").Updates(&record)
	return record.ID, database.RequireChange(result)
}

func (s *Service) SetStatus(ctx context.Context, id uint64, active bool) (Tag, error) {
	result := s.db.WithContext(ctx).Model(&TagRecord{}).Where("id = ?", id).Update("status", blog.StatusValue(active))
	if err := database.RequireChange(result); err != nil {
		return Tag{}, err
	}
	return s.Get(ctx, id, true)
}
