package site

import (
	"testing"

	"gorm.io/gorm"

	"mossline/internal/platform/database/dbtest"
)

func TestBootstrapDefaults(t *testing.T) {
	db, _ := dbtest.DryRun(t)
	created := make(map[string]any)
	// DryRun 不返回查询结果，用已创建的表名模拟第二次启动时查到单例
	err := db.Callback().Query().After("gorm:query").Register("test:existing", func(tx *gorm.DB) {
		if created[tx.Statement.Table] != nil {
			tx.RowsAffected = 1
		}
	})
	if err != nil {
		t.Fatal(err)
	}
	err = db.Callback().Create().After("gorm:create").Register("test:defaults", func(tx *gorm.DB) {
		table := tx.Statement.Table
		if created[table] != nil {
			t.Errorf("repeated insert into %s", table)
		}
		created[table] = tx.Statement.Dest
	})
	if err != nil {
		t.Fatal(err)
	}
	err = db.Callback().Update().Before("gorm:update").Register("test:no-overwrite", func(tx *gorm.DB) {
		t.Errorf("unexpected update of %s", tx.Statement.Table)
	})
	if err != nil {
		t.Fatal(err)
	}
	for range 2 {
		if err := BootstrapDefaults(t.Context(), db); err != nil {
			t.Fatal(err)
		}
	}
	about, ok := created["about"].(*AboutRecord)
	if !ok || about.ID != 1 || about.Content != "" || about.ContentType != "markdown" || about.Status != "draft" || about.PublishedAt != nil {
		t.Errorf("unexpected about defaults: %+v", about)
	}
	appearance, ok := created["site_appearance"].(*SiteAppearanceRecord)
	if !ok || appearance.ID != 1 || appearance.OverlayEnabled == nil || !*appearance.OverlayEnabled ||
		appearance.HomepageTitle != defaultHomepageTitle || appearance.HomepageSubtitle != "个人博客，写生活与技术。" {
		t.Errorf("unexpected appearance defaults: %+v", appearance)
	}
}
