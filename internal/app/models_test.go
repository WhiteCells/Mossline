package app

import (
	"strings"
	"testing"

	"gorm.io/gorm"

	"mossline/internal/platform/database/dbtest"
)

func TestRegisteredModelsHaveComments(t *testing.T) {
	db, _ := dbtest.DryRun(t)
	tables := map[string]int{
		"users": 12, "sessions": 6, "categories": 10, "tags": 8, "posts": 18, "post_tags": 3,
		"moments": 10, "friends": 11, "about": 8, "site_appearance": 6,
		"attachments": 11, "attachment_refs": 7, "audit_logs": 10,
	}
	for _, model := range models() {
		stmt := &gorm.Statement{DB: db}
		if err := stmt.Parse(model); err != nil {
			t.Fatal(err)
		}
		if count, ok := tables[stmt.Table]; !ok || count != len(stmt.Schema.DBNames) {
			t.Errorf("unexpected table or column count for %s: %d", stmt.Table, len(stmt.Schema.DBNames))
		}
		delete(tables, stmt.Table)
		if strings.TrimSpace(model.TableComment()) == "" {
			t.Errorf("missing table comment for %s", stmt.Table)
		}
		for _, name := range stmt.Schema.DBNames {
			if strings.TrimSpace(stmt.Schema.FieldsByDBName[name].Comment) == "" {
				t.Errorf("missing column comment for %s.%s", stmt.Table, name)
			}
		}
	}
	if len(tables) != 0 {
		t.Errorf("missing models: %v", tables)
	}
}
