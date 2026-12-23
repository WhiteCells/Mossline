package attachment

import (
	"context"
	"fmt"
	"strings"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

// ClearReferences 在删除所属内容的同一事务中移除该内容的全部引用
func ClearReferences(ctx context.Context, tx *gorm.DB, ownerType string, ownerID uint64) error {
	if !validOwnerType(ownerType) {
		return ErrInvalid
	}
	return tx.WithContext(ctx).Where("owner_type = ? AND owner_id = ?", ownerType, ownerID).
		Delete(&AttachmentRefRecord{}).Error
}

// ListByOwner 查询指定内容引用的未删除附件，同一附件仅返回一次
func ListByOwner(ctx context.Context, db *gorm.DB, ownerType string, ownerID uint64) ([]AttachmentView, error) {
	items, err := ListByOwners(ctx, db, ownerType, []uint64{ownerID})
	return items[ownerID], err
}

// ListByOwners 按内容 ID 批量加载附件，无引用时保留空数组
func ListByOwners(ctx context.Context, db *gorm.DB, ownerType string, ids []uint64) (map[uint64][]AttachmentView, error) {
	if !validOwnerType(ownerType) {
		return nil, ErrInvalid
	}
	items := make(map[uint64][]AttachmentView, len(ids))
	if len(ids) == 0 {
		return items, nil
	}
	var rows []struct {
		OwnerID uint64
		AttachmentView
	}
	err := db.WithContext(ctx).Model(&AttachmentRecord{}).
		Distinct("ar.owner_id, attachments.id, attachments.original_name AS name, attachments.url, attachments.mime_type, attachments.size").
		Joins("JOIN attachment_refs ar ON ar.attachment_id = attachments.id").
		Where("ar.owner_type = ? AND ar.owner_id IN ?", ownerType, ids).
		Find(&rows).Error
	if err != nil {
		return nil, err
	}
	for _, id := range ids {
		items[id] = []AttachmentView{}
	}
	for _, row := range rows {
		items[row.OwnerID] = append(items[row.OwnerID], row.AttachmentView)
	}
	return items, nil
}

// SyncReferences 按内容中包含的附件 URL 重建引用，并清除当前编辑关联键的临时引用
// 必须使用内容写入的同一事务，提交和回滚由调用方负责
func SyncReferences(ctx context.Context, tx *gorm.DB, ownerType string, ownerID uint64, relationKey, title, content string) error {
	if !validOwnerType(ownerType) {
		return ErrInvalid
	}
	tx = tx.WithContext(ctx)
	if relationKey != "" {
		err := tx.Where("owner_type = ? AND relation_key = ? AND (owner_id IS NULL OR owner_id = ?)", ownerType, relationKey, ownerID).
			Delete(&AttachmentRefRecord{}).Error
		if err != nil {
			return err
		}
	}
	err := tx.Where("owner_type = ? AND owner_id = ? AND relation_key = 'content'", ownerType, ownerID).
		Delete(&AttachmentRefRecord{}).Error
	if err != nil || strings.TrimSpace(content) == "" {
		return err
	}
	var files []AttachmentRecord
	if err := tx.Select("id", "url").Where("INSTR(?, url) > 0", content).Find(&files).Error; err != nil {
		return err
	}
	var refs []AttachmentRefRecord
	for _, file := range files {
		if containsAttachmentURL(content, file.URL) {
			refs = append(refs, AttachmentRefRecord{
				AttachmentID: file.ID, OwnerType: ownerType, OwnerID: &ownerID,
				RelationKey: "content", Title: &title,
			})
		}
	}
	if len(refs) == 0 {
		return nil
	}
	return tx.Clauses(clause.Insert{Modifier: "IGNORE"}).CreateInBatches(&refs, 200).Error
}

// containsAttachmentURL 判断内容中是否存在完整的附件 URL，避免把扩展名或路径更长的地址误判为同一附件
func containsAttachmentURL(content, target string) bool {
	if target == "" || len(content) < len(target) {
		return false
	}
	for search := 0; search <= len(content)-len(target); {
		index := strings.Index(content[search:], target)
		if index < 0 {
			return false
		}
		start := search + index
		end := start + len(target)
		if (start == 0 || !isURLPrefixByte(content[start-1])) && (end == len(content) || !isURLSuffixByte(content[end])) {
			return true
		}
		search = start + 1
	}
	return false
}

func isURLPrefixByte(b byte) bool {
	return isURLSuffixByte(b) || b == '/'
}

func isURLSuffixByte(b byte) bool {
	return (b >= 'a' && b <= 'z') || (b >= 'A' && b <= 'Z') || (b >= '0' && b <= '9') ||
		b == '_' || b == '-' || b == '.' || b == '~' || b == '%' || b == '/'
}

func validOwnerType(v string) bool {
	switch v {
	case "post", "moment", "about", "user", "friend", "site":
		return true
	}
	return false
}

func adminURL(ownerType string, id uint64) string {
	switch ownerType {
	case "post":
		return fmt.Sprintf("/admin/posts/%d/edit", id)
	case "moment":
		return fmt.Sprintf("/admin/moments/%d/edit", id)
	case "user":
		return "/admin/users"
	case "friend":
		return "/admin/friends"
	case "site":
		return "/admin/appearance"
	case "about":
		return "/admin/about"
	}
	return ""
}
