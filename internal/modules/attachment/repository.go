package attachment

import (
	"context"
	"errors"

	"gorm.io/gorm"

	"mossline/internal/platform/database"
)

// 一次查询区分不存在、需要权限和公开可见三种情况
const fileVisibilitySQL = `EXISTS (
	SELECT 1 FROM attachment_refs ar
	WHERE ar.attachment_id = attachments.id AND ar.owner_id IS NOT NULL AND (
		(ar.owner_type = 'post' AND EXISTS (
			SELECT 1 FROM posts p WHERE p.id = ar.owner_id AND p.deleted_at IS NULL
				AND p.status = 'published' AND p.published_at IS NOT NULL AND p.published_at <= NOW(6)))
		OR (ar.owner_type = 'moment' AND EXISTS (
			SELECT 1 FROM moments m WHERE m.id = ar.owner_id AND m.deleted_at IS NULL
				AND m.status = 'published' AND m.visibility = 'public'
				AND m.published_at IS NOT NULL AND m.published_at <= NOW(6)))
		OR (ar.owner_type = 'about' AND EXISTS (
			SELECT 1 FROM about a WHERE a.id = ar.owner_id AND a.status = 'published'))
		OR (ar.owner_type = 'site' AND EXISTS (
			SELECT 1 FROM site_appearance s WHERE s.id = ar.owner_id))
		OR (ar.owner_type = 'friend' AND EXISTS (
			SELECT 1 FROM friends f WHERE f.id = ar.owner_id AND f.deleted_at IS NULL AND f.is_active = TRUE))
	)
)`

func (s *Service) fileVisibility(ctx context.Context, storageKey string) (bool, error) {
	var public bool
	err := s.db.WithContext(ctx).Model(&AttachmentRecord{}).Select(fileVisibilitySQL).
		Where("storage_key = ?", storageKey).Take(&public).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return false, ErrNotFound
	}
	return public, err
}

func withUploader(query *gorm.DB) *gorm.DB {
	return query.Select(`attachments.id, attachments.original_name, attachments.file_name,
		attachments.storage_key, attachments.mime_type, attachments.size, attachments.url,
		attachments.created_at, u.nickname AS uploader`).
		Joins("LEFT JOIN users u ON u.id = attachments.user_id")
}

func (s *Service) queryAttachments(ctx context.Context, opt ListQuery) ([]Attachment, int64, error) {
	query := s.db.WithContext(ctx).Model(&AttachmentRecord{})
	if opt.Search != "" {
		needle := "%" + opt.Search + "%"
		query = query.Where("attachments.original_name LIKE ? OR attachments.file_name LIKE ?", needle, needle)
	}
	switch opt.Type {
	case "image":
		query = query.Where("attachments.mime_type LIKE 'image/%'")
	case "document":
		query = query.Where("attachments.mime_type NOT LIKE 'image/%' AND attachments.mime_type <> 'application/octet-stream'")
	case "other":
		query = query.Where("attachments.mime_type = 'application/octet-stream'")
	}
	const referenced = "EXISTS (SELECT 1 FROM attachment_refs ar WHERE ar.attachment_id = attachments.id AND ar.owner_id IS NOT NULL)"
	switch opt.Referenced {
	case "true":
		query = query.Where(referenced)
	case "false":
		query = query.Where("NOT " + referenced)
	}
	if opt.DateFrom != "" {
		query = query.Where("attachments.created_at >= ?", opt.DateFrom)
	}
	if opt.DateTo != "" {
		query = query.Where("attachments.created_at < DATE_ADD(?, INTERVAL 1 DAY)", opt.DateTo)
	}
	order := database.OrderBy(opt.Sort, opt.Order, "attachments.created_at", map[string]string{
		"name": "attachments.original_name", "size": "attachments.size", "created_at": "attachments.created_at",
	})
	return database.Page[Attachment](query.Order(order), opt.Page, opt.Size, withUploader)
}

// populateAttachments 填充附件展示字段并一次加载整页正式引用，忽略尚未绑定内容的临时引用
func (s *Service) populateAttachments(ctx context.Context, items []Attachment) error {
	if len(items) == 0 {
		return nil
	}
	ids := make([]uint64, len(items))
	byID := make(map[uint64]*Attachment, len(items))
	for i := range items {
		item := &items[i]
		item.Name = item.OriginalName
		item.UpdatedAt = item.CreatedAt
		item.References = []Reference{}
		ids[i] = item.ID
		byID[item.ID] = item
	}
	var rows []struct {
		ID, AttachmentID, OwnerID uint64
		OwnerType, Title          string
	}
	err := s.db.WithContext(ctx).Model(&AttachmentRefRecord{}).
		Select("id, attachment_id, owner_id, owner_type, COALESCE(title, '') AS title").
		Where("attachment_id IN ? AND owner_id IS NOT NULL", ids).
		Order("created_at DESC").Find(&rows).Error
	if err != nil {
		return err
	}
	for _, row := range rows {
		item := byID[row.AttachmentID]
		item.References = append(item.References, Reference{
			ID: row.ID, Type: row.OwnerType, Title: row.Title, URL: adminURL(row.OwnerType, row.OwnerID),
		})
	}
	return nil
}

func checkUnreferenced(db *gorm.DB, ids []uint64) error {
	var count int64
	err := db.Model(&AttachmentRefRecord{}).Where("attachment_id IN ? AND owner_id IS NOT NULL", ids).Count(&count).Error
	if err != nil {
		return err
	}
	if count > 0 {
		return ErrReferenced
	}
	return nil
}
