package database

import (
	"errors"
	"fmt"
	"strings"

	"github.com/go-sql-driver/mysql"
	"gorm.io/gorm"

	"mossline/internal/platform/apperr"
)

// Classify 将记录不存在、唯一约束和外键冲突映射为业务错误
func Classify(err error) error {
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return apperr.ErrNotFound
	}
	var mysqlErr *mysql.MySQLError
	if errors.As(err, &mysqlErr) {
		switch mysqlErr.Number {
		case 1062:
			return apperr.ErrConflict
		case 1451, 1452:
			return apperr.ErrInvalid
		}
	}
	return err
}

// NullableString 将空白字符串保存为 SQL NULL
func NullableString(value string) *string {
	value = strings.TrimSpace(value)
	if value == "" {
		return nil
	}
	return &value
}

// OrderBy 仅从白名单选择 SQL 排序列，未知字段使用默认列，默认降序
func OrderBy(requested, direction, fallback string, allowed map[string]string) string {
	column := allowed[requested]
	if column == "" {
		column = fallback
	}
	order := "DESC"
	if strings.EqualFold(direction, "asc") {
		order = "ASC"
	}
	return fmt.Sprintf("%s %s", column, order)
}

// RequireChange 检查按 ID 更新的结果，未影响任何记录时报告资源不存在
func RequireChange(result *gorm.DB) error {
	if result.Error != nil {
		return Classify(result.Error)
	}
	if result.RowsAffected == 0 {
		return apperr.ErrNotFound
	}
	return nil
}

// Page 复用筛选条件统计总数和查询当前页，额外的关联查询仅用于加载当前页
func Page[T any](query *gorm.DB, page, size int, scopes ...func(*gorm.DB) *gorm.DB) ([]T, int64, error) {
	var total int64
	if err := query.Session(&gorm.Session{}).Select("*").Count(&total).Error; err != nil {
		return nil, 0, err
	}
	var items []T
	err := query.Scopes(scopes...).Limit(size).Offset((page - 1) * size).Find(&items).Error
	return items, total, err
}
