package friend

import (
	"context"

	"mossline/internal/platform/apperr"
	"mossline/internal/platform/database"
)

// List 查询分页友链，公开读取仅返回启用项
func (s *Service) List(ctx context.Context, opt ListQuery) ([]Friend, int64, error) {
	query := s.db.WithContext(ctx).Model(&FriendRecord{})
	if !opt.Admin || opt.Status == "active" {
		query = query.Where("is_active = ?", true)
	} else if opt.Status == "disabled" {
		query = query.Where("is_active = ?", false)
	}
	if opt.Search != "" {
		needle := "%" + opt.Search + "%"
		query = query.Where("name LIKE ? OR url LIKE ? OR description LIKE ?", needle, needle, needle)
	}
	order := database.OrderBy(opt.Sort, opt.Order, "sort_order", map[string]string{
		"name": "name", "sort": "sort_order", "created_at": "created_at", "updated_at": "updated_at",
	})
	return database.Page[Friend](query.Order(order), opt.Page, opt.Size)
}

func (s *Service) Get(ctx context.Context, id uint64, admin bool) (Friend, error) {
	query := s.db.WithContext(ctx).Model(&FriendRecord{})
	if !admin {
		query = query.Where("is_active = ?", true)
	}
	var item Friend
	err := query.Take(&item, id).Error
	return item, database.Classify(err)
}

func (s *Service) store(ctx context.Context, item Friend) (uint64, error) {
	record := FriendRecord{
		ID: item.ID, Name: item.Name, URL: item.URI, LogoURL: database.NullableString(item.Logo),
		Description: database.NullableString(item.Desc), GroupName: database.NullableString(item.Group),
		SortOrder: item.Sort, IsActive: &item.Activate,
	}
	db := s.db.WithContext(ctx)
	if record.ID == 0 {
		err := db.Create(&record).Error
		return record.ID, database.Classify(err)
	}
	result := db.Select("name", "url", "logo_url", "description", "group_name", "sort_order", "is_active").Updates(&record)
	return record.ID, database.RequireChange(result)
}

func (s *Service) SetStatus(ctx context.Context, id uint64, active bool) (Friend, error) {
	result := s.db.WithContext(ctx).Model(&FriendRecord{}).Where("id = ?", id).Update("is_active", active)
	if err := database.RequireChange(result); err != nil {
		return Friend{}, err
	}
	return s.Get(ctx, id, true)
}

func (s *Service) Delete(ctx context.Context, ids []uint64) error {
	if len(ids) == 0 {
		return apperr.ErrInvalid
	}
	return s.db.WithContext(ctx).Delete(&FriendRecord{}, ids).Error
}
