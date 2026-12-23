package database

import (
	"fmt"
	"strings"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"
	"gorm.io/gorm/schema"
)

type columnInfo struct {
	TableName, TableComment   string
	ColumnName, ColumnComment string
	ColumnType, Extra         string
	ColumnDefault             *string
	NotNull                   bool
}

// matches 检查 MySQL 的实际列定义，防止同步注释时用旧模型覆盖已扩容的字段或更改默认值
func (c columnInfo) matches(db *gorm.DB, field *schema.Field) bool {
	dataType := strings.TrimSuffix(db.Dialector.DataTypeOf(field), " NULL")
	if dataType == "boolean" {
		dataType = "tinyint(1)"
	}
	if c.Extra == "auto_increment" {
		c.ColumnType += " AUTO_INCREMENT"
	}
	if c.ColumnType != dataType || c.NotNull != field.NotNull {
		return false
	}

	if c.ColumnDefault == nil {
		return (c.Extra == "" || c.Extra == "auto_increment") && field.TagSettings["DEFAULT"] == ""
	}
	value := *c.ColumnDefault
	if c.Extra != "" {
		// MySQL 将 ON UPDATE 保存在 EXTRA 中，GORM 将它和默认时间写在同一个标签里
		if !strings.HasPrefix(c.Extra, "DEFAULT_GENERATED") {
			return false
		}
		value += strings.ToUpper(strings.TrimPrefix(c.Extra, "DEFAULT_GENERATED"))
	}
	if b, ok := field.DefaultValueInterface.(bool); ok {
		return (b && value == "1") || (!b && value == "0")
	}
	return field.HasDefaultValue && value == field.DefaultValue
}

// syncComments 一次读取现有注释，每张表只对有差异的字段执行一次 ALTER TABLE
func syncComments(db *gorm.DB, models []Model) error {
	tables := make([]string, 0, len(models))
	for _, model := range models {
		tables = append(tables, model.TableName())
	}
	var rows []columnInfo
	err := db.Raw(`SELECT t.TABLE_NAME AS table_name, t.TABLE_COMMENT AS table_comment,
        c.COLUMN_NAME AS column_name, c.COLUMN_COMMENT AS column_comment,
        c.IS_NULLABLE = 'NO' AS not_null, c.COLUMN_DEFAULT AS column_default, c.EXTRA AS extra,
        IF(c.COLLATION_NAME <> t.TABLE_COLLATION,
           CONCAT(c.COLUMN_TYPE, ' character set ', c.CHARACTER_SET_NAME, ' collate ', c.COLLATION_NAME),
           c.COLUMN_TYPE) AS column_type
        FROM information_schema.TABLES t
        JOIN information_schema.COLUMNS c USING (TABLE_SCHEMA, TABLE_NAME)
        WHERE t.TABLE_SCHEMA = DATABASE() AND t.TABLE_NAME IN ?`, tables).Scan(&rows).Error
	if err != nil {
		return fmt.Errorf("read schema comments: %w", err)
	}
	columns := make(map[string]map[string]columnInfo, len(models))
	for _, row := range rows {
		if columns[row.TableName] == nil {
			columns[row.TableName] = make(map[string]columnInfo)
		}
		columns[row.TableName][row.ColumnName] = row
	}
	var statements []string
	for _, model := range models {
		query, err := commentSQL(db, model, columns[model.TableName()])
		if err != nil {
			return fmt.Errorf("sync comments for %s: %w", model.TableName(), err)
		}
		if query != "" {
			statements = append(statements, query)
		}
	}
	// MySQL DDL 会隐式提交，在执行第一条语句前先检查完所有待变更的列
	for _, query := range statements {
		if err := db.Exec(query).Error; err != nil {
			return fmt.Errorf("apply model comments: %w", err)
		}
	}
	return nil
}

func commentSQL(db *gorm.DB, model Model, columns map[string]columnInfo) (string, error) {
	stmt := &gorm.Statement{DB: db}
	if err := stmt.Parse(model); err != nil {
		return "", err
	}
	var changes []string
	for i, name := range stmt.Schema.DBNames {
		field := stmt.Schema.FieldsByDBName[name]
		col, ok := columns[name]
		if !ok {
			return "", fmt.Errorf("missing column %s after auto migration", name)
		}
		if i == 0 && col.TableComment != model.TableComment() {
			changes = append(changes, db.Dialector.Explain("COMMENT = ?", model.TableComment()))
		}
		if col.ColumnComment == field.Comment {
			continue
		}
		if !col.matches(db, field) {
			return "", fmt.Errorf("column %s differs from the GORM model, check its definition before changing the comment", name)
		}
		// MySQL 修改列注释必须重述完整列定义
		definition := db.Migrator().FullDataTypeOf(field)
		changes = append(changes, "MODIFY COLUMN "+stmt.Quote(clause.Column{Name: name})+" "+definition.SQL)
	}
	if len(changes) == 0 {
		return "", nil
	}
	table := stmt.Quote(clause.Table{Name: stmt.Table})
	return "ALTER TABLE " + table + " ALGORITHM=INPLACE, LOCK=NONE, " + strings.Join(changes, ", "), nil
}
