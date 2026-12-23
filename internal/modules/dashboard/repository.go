package dashboard

import (
	"context"

	"gorm.io/gorm"

	"mossline/internal/modules/attachment"
)

// counts 在一次查询中统计各资源的未删除记录
func counts(ctx context.Context, db *gorm.DB) (Stats, error) {
	var stats Stats
	err := db.WithContext(ctx).Raw(`SELECT
		(SELECT COUNT(*) FROM users WHERE deleted_at IS NULL) AS users,
		(SELECT COUNT(*) FROM posts WHERE deleted_at IS NULL) AS posts,
		(SELECT COUNT(*) FROM categories WHERE deleted_at IS NULL) AS categories,
		(SELECT COUNT(*) FROM tags WHERE deleted_at IS NULL) AS tags,
		(SELECT COUNT(*) FROM moments WHERE deleted_at IS NULL) AS moments,
		(SELECT COUNT(*) FROM attachments WHERE deleted_at IS NULL) AS attachments`).Scan(&stats).Error
	return stats, err
}

func storageUsed(ctx context.Context, db *gorm.DB) (int64, error) {
	var used int64
	err := db.WithContext(ctx).Model(&attachment.AttachmentRecord{}).Select("COALESCE(SUM(size), 0)").Scan(&used).Error
	return used, err
}
