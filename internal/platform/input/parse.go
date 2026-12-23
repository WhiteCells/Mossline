// input 解析多个模块共用的输入格式
package input

import (
	"encoding/json"
	"strconv"
	"strings"
	"time"

	"mossline/internal/platform/apperr"
)

// OptionalID 接受 JSON 数字或字符串 ID，空值表示无关联
func OptionalID(value any) (*uint64, error) {
	var id uint64
	switch v := value.(type) {
	case nil:
		return nil, nil
	case float64:
		id = uint64(v)
		if v <= 0 || v != float64(id) {
			return nil, apperr.ErrInvalid
		}
	case string:
		if strings.TrimSpace(v) == "" {
			return nil, nil
		}
		parsed, err := strconv.ParseUint(v, 10, 64)
		if err != nil || parsed == 0 {
			return nil, apperr.ErrInvalid
		}
		id = parsed
	case json.Number:
		return OptionalID(v.String())
	default:
		return nil, apperr.ErrInvalid
	}
	return &id, nil
}

// IDs 将输入转换为正整数 ID，去重并保留首次出现的顺序
func IDs(values []any) ([]uint64, error) {
	seen := map[uint64]struct{}{}
	ids := make([]uint64, 0, len(values))
	for _, value := range values {
		parsed, err := OptionalID(value)
		if err != nil || parsed == nil {
			return nil, apperr.ErrInvalid
		}
		id := *parsed
		if _, ok := seen[id]; ok {
			continue
		}
		seen[id] = struct{}{}
		ids = append(ids, id)
	}
	return ids, nil
}

// Date 接受 RFC3339 和兼容日期格式，统一转换到配置时区
// 不带时区的兼容格式按配置时区解释，空值表示未设置
func Date(value *string, location *time.Location) (*time.Time, error) {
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
	return nil, apperr.ErrInvalid
}
