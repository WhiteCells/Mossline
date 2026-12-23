package database

import (
	"strings"
	"testing"
	"time"

	"mossline/internal/platform/database/dbtest"
)

type commentExample struct {
	ID        uint64    `gorm:"primaryKey;autoIncrement;not null;comment:主键"`
	Name      string    `gorm:"size:100;not null;default:'';comment:名称"`
	UpdatedAt time.Time `gorm:"precision:6;not null;default:CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6);comment:更新时间"`
}

func (commentExample) TableName() string    { return "examples" }
func (commentExample) TableComment() string { return "示例表" }

func TestCommentSQL(t *testing.T) {
	db, _ := dbtest.DryRun(t)
	timestamp, empty := "CURRENT_TIMESTAMP(6)", ""
	columns := map[string]columnInfo{
		"id":         {ColumnType: "bigint unsigned", NotNull: true, Extra: "auto_increment", ColumnComment: "主键"},
		"name":       {ColumnType: "varchar(100)", NotNull: true, ColumnDefault: &empty},
		"updated_at": {ColumnType: "datetime(6)", NotNull: true, ColumnDefault: &timestamp, Extra: "DEFAULT_GENERATED on update CURRENT_TIMESTAMP(6)"},
	}
	sql, err := commentSQL(db, commentExample{}, columns)
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(sql, "`id`") || strings.Count(sql, "MODIFY COLUMN") != 2 {
		t.Errorf("unexpected modified columns: %s", sql)
	}
	for _, part := range []string{"COMMENT = '示例表'", "DEFAULT '' COMMENT '名称'", "DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6) COMMENT '更新时间'"} {
		if !strings.Contains(sql, part) {
			t.Errorf("missing %q in %s", part, sql)
		}
	}
	for key, comment := range map[string]string{"id": "主键", "name": "名称", "updated_at": "更新时间"} {
		col := columns[key]
		col.TableComment, col.ColumnComment = "示例表", comment
		columns[key] = col
	}
	if sql, err := commentSQL(db, commentExample{}, columns); err != nil || sql != "" {
		t.Errorf("unchanged table should not need DDL: %s %v", sql, err)
	}

	// 实际列比模型更宽时，不允许用注释更新隐式缩短列宽
	columns["name"] = columnInfo{ColumnType: "varchar(255)", NotNull: true, ColumnDefault: &empty}
	if sql, err := commentSQL(db, commentExample{}, columns); err == nil || sql != "" {
		t.Errorf("expected error for mismatched type: %s %v", sql, err)
	}
}
