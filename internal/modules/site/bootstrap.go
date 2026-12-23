package site

import (
	"context"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

// BootstrapDefaults 仅补齐缺失的关于页和外观配置，并发启动时保留先写入的记录
func BootstrapDefaults(ctx context.Context, db *gorm.DB) error {
	db = db.WithContext(ctx)
	for _, record := range []any{&AboutRecord{ID: 1}, &SiteAppearanceRecord{ID: 1}} {
		if err := db.Clauses(clause.OnConflict{DoNothing: true}).FirstOrCreate(record).Error; err != nil {
			return err
		}
	}
	return nil
}
