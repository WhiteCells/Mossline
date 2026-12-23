package database

import (
	"database/sql"
	"strings"
	"testing"

	"gorm.io/gorm"
	"gorm.io/gorm/migrator"

	"mossline/internal/platform/database/dbtest"
)

func TestMigrationSession(t *testing.T) {
	db, lastSQL := dbtest.DryRun(t)
	original := db.Dialector
	tx, err := migrationSession(t.Context(), db)
	if err != nil {
		t.Fatal(err)
	}
	if _, ok := db.Get("gorm:table_options"); ok || db.Dialector != original {
		t.Fatal("migration options leaked to the application connection")
	}

	model := commentExample{}
	m := tx.Migrator()
	if err := m.CreateTable(model); err != nil {
		t.Fatal(err)
	}
	for _, part := range []string{"CREATE TABLE `examples`", "COMMENT '名称'", "ON UPDATE CURRENT_TIMESTAMP(6)", "ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"} {
		if !strings.Contains(lastSQL(), part) {
			t.Errorf("missing %q in %s", part, lastSQL())
		}
	}
	if err := m.AddColumn(model, "name"); err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(lastSQL(), "ADD `name` varchar(100)") {
		t.Fatalf("missing column definition in %s", lastSQL())
	}

	// 模拟已有数据库中较宽的字段，迁移不能通过 MODIFY 将它缩短。
	stmt := &gorm.Statement{DB: tx}
	if err := stmt.Parse(model); err != nil {
		t.Fatal(err)
	}
	wideColumn := migrator.ColumnType{
		DataTypeValue: sql.NullString{String: "varchar", Valid: true},
		LengthValue:   sql.NullInt64{Int64: 255, Valid: true},
	}
	before := lastSQL()
	if err := m.MigrateColumn(model, stmt.Schema.FieldsByDBName["name"], wideColumn); err != nil {
		t.Fatal(err)
	}
	if lastSQL() != before {
		t.Errorf("unexpected change to an existing column: %s", lastSQL())
	}
}
