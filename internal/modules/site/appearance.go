package site

import (
	"net/url"
	"strings"
	"unicode"
	"unicode/utf8"
)

const (
	defaultHomepageTitle = "Mossline"
	maxHomepageTitle     = 80
	maxHomepageSubtitle  = 160
)

// normalizeHomepageText 区分省略和清空，按字符数校验修剪后的单行文本
func normalizeHomepageText(input *string, maxLength int, fallback string) (*string, bool) {
	if input == nil {
		return nil, true
	}
	value := strings.TrimSpace(*input)
	if utf8.RuneCountInString(value) > maxLength || strings.IndexFunc(value, unicode.IsControl) >= 0 || strings.ContainsAny(value, "\u2028\u2029") {
		return nil, false
	}
	if value == "" {
		value = fallback
	}
	return &value, true
}

// validBackgroundURL 只允许站内绝对路径或完整 HTTP(S) 地址，空值表示恢复默认背景
func validBackgroundURL(raw string) bool {
	if raw == "" {
		return true
	}
	if len(raw) > 1000 || strings.ContainsAny(raw, `\`) || strings.IndexFunc(raw, unicode.IsSpace) >= 0 || strings.IndexFunc(raw, unicode.IsControl) >= 0 {
		return false
	}
	parsed, err := url.Parse(raw)
	if err != nil || parsed.User != nil || parsed.Fragment != "" {
		return false
	}
	if parsed.Scheme == "" {
		return parsed.Host == "" && strings.HasPrefix(parsed.Path, "/") && !strings.HasPrefix(parsed.Path, "//") && !strings.Contains(parsed.Path, "..") && !strings.ContainsAny(parsed.Path, `\`)
	}
	return (parsed.Scheme == "http" || parsed.Scheme == "https") && parsed.Hostname() != ""
}
