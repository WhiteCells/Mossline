package content

import (
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"net/url"
	"strconv"
	"strings"
	"time"
)

var (
	ErrNotFound   = errors.New("resource not found")
	ErrConflict   = errors.New("resource conflict")
	ErrInvalid    = errors.New("invalid input")
	ErrReferenced = errors.New("resource is referenced")
)

func nullable(value string) any {
	if strings.TrimSpace(value) == "" {
		return nil
	}
	return strings.TrimSpace(value)
}

// nullableUint 接受 JSON 数字或字符串 ID，空值表示无关联，非正整数返回错误
func nullableUint(value any) (any, error) {
	if value == nil {
		return nil, nil
	}
	switch typed := value.(type) {
	case float64:
		if typed <= 0 || typed != float64(uint64(typed)) {
			return nil, ErrInvalid
		}
		return uint64(typed), nil
	case string:
		if strings.TrimSpace(typed) == "" {
			return nil, nil
		}
		id, err := strconv.ParseUint(typed, 10, 64)
		if err != nil || id == 0 {
			return nil, ErrInvalid
		}
		return id, nil
	case json.Number:
		id, err := strconv.ParseUint(string(typed), 10, 64)
		if err != nil || id == 0 {
			return nil, ErrInvalid
		}
		return id, nil
	default:
		return nil, ErrInvalid
	}
}

// parseIDs 将输入转换为正整数 ID，去重并保留首次出现的顺序
func parseIDs(values []any) ([]uint64, error) {
	seen := map[uint64]struct{}{}
	ids := make([]uint64, 0, len(values))
	for _, value := range values {
		parsed, err := nullableUint(value)
		if err != nil || parsed == nil {
			return nil, ErrInvalid
		}
		id := parsed.(uint64)
		if _, ok := seen[id]; ok {
			continue
		}
		seen[id] = struct{}{}
		ids = append(ids, id)
	}
	return ids, nil
}

// parseDate 接受 RFC3339 和兼容日期格式，统一转换到配置时区
// 不带时区的兼容格式按配置时区解释，空值表示未设置
func parseDate(value *string, location *time.Location) (*time.Time, error) {
	if value == nil || strings.TrimSpace(*value) == "" {
		return nil, nil
	}
	if location == nil {
		location = time.UTC
	}
	if parsed, err := time.Parse(time.RFC3339, *value); err == nil {
		converted := parsed.In(location)
		return &converted, nil
	}
	for _, layout := range []string{"2006-01-02T15:04", "2006-01-02 15:04:05"} {
		if parsed, err := time.ParseInLocation(layout, *value, location); err == nil {
			return &parsed, nil
		}
	}
	return nil, ErrInvalid
}

// normalizePostPublishedAt 规范化发布时间，立即发布不能使用未来时间
// 定时发布必须提供未来时间，其他状态保留传入时间
func normalizePostPublishedAt(status string, publishedAt *time.Time, now time.Time) (*time.Time, error) {
	now = now.UTC()
	switch status {
	case "published":
		if publishedAt == nil || publishedAt.After(now) {
			return &now, nil
		}
	case "scheduled":
		if publishedAt == nil || !publishedAt.After(now) {
			return nil, ErrInvalid
		}
	}
	return publishedAt, nil
}

func validSlug(value string) bool {
	value = strings.TrimSpace(value)
	if value == "" || len(value) > 255 || strings.HasPrefix(value, "-") || strings.HasSuffix(value, "-") {
		return false
	}
	for _, r := range value {
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') || r == '-' || (r >= '\u4e00' && r <= '\u9fff') {
			continue
		}
		return false
	}
	return true
}

func validStatus(value string, allowed ...string) bool {
	for _, candidate := range allowed {
		if value == candidate {
			return true
		}
	}
	return false
}

func validHTTPURL(value string) bool {
	parsed, err := url.ParseRequestURI(strings.TrimSpace(value))
	return err == nil && (parsed.Scheme == "http" || parsed.Scheme == "https") && parsed.Host != ""
}

func nullString(value sql.NullString) string {
	if value.Valid {
		return value.String
	}
	return ""
}

func nullTime(value sql.NullTime) *time.Time {
	if value.Valid {
		item := value.Time
		return &item
	}
	return nil
}

// orderBy 仅从白名单选择 SQL 排序列，未知字段使用默认列，默认降序
func orderBy(requested, direction, fallback string, allowed map[string]string) string {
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

func placeholders(size int) string { return strings.TrimRight(strings.Repeat("?,", size), ",") }
