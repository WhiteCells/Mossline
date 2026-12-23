// blog 提供文章、分类和标签的共用规则及关联模型
package blog

import "strings"

func ValidSlug(value string) bool {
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
