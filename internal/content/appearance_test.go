package content

import (
	"strings"
	"testing"
)

func TestValidBackgroundURL(t *testing.T) {
	for _, raw := range []string{"", "/uploads/2026/cover.webp", "/media/cover.webp", "https://example.com/cover.jpg?width=1920", "http://localhost:8080/uploads/a.png"} {
		if !validBackgroundURL(raw) {
			t.Errorf("rejected valid URL %q", raw)
		}
	}
	for _, raw := range []string{"javascript:alert(1)", "data:image/png;base64,aaa", "//example.com/a.jpg", "/uploads/../private", "/uploads/%2e%2e/private", "/%2fexample.com/a.png", "/uploads/%5ca.png", "https:///a.jpg", "https://user:pass@example.com/a", "https://example.com/a\nb", `https://example.com\a.jpg`, "https://example.com/a b", strings.Repeat("a", 1001)} {
		if validBackgroundURL(raw) {
			t.Errorf("accepted invalid URL %q", raw)
		}
	}
}

func TestNormalizeHomepageText(t *testing.T) {
	t.Run("omitted text stays unset", func(t *testing.T) {
		got, ok := normalizeHomepageText(nil, maxHomepageTitle, defaultHomepageTitle)
		if got != nil || !ok {
			t.Errorf("normalize omitted value = %v, %t, want nil, true", got, ok)
		}
	})
	for _, test := range []struct {
		name, input, fallback, want string
		maxLength                   int
	}{
		{"blank title restores default", " \n　", defaultHomepageTitle, defaultHomepageTitle, maxHomepageTitle},
		{"blank subtitle stays blank", "　\t ", "", "", maxHomepageSubtitle},
		{"trims whitespace", "  林间笔记 🌿  ", defaultHomepageTitle, "林间笔记 🌿", maxHomepageTitle},
		{"unicode title limit", strings.Repeat("林", maxHomepageTitle), defaultHomepageTitle, strings.Repeat("林", maxHomepageTitle), maxHomepageTitle},
		{"unicode subtitle limit", strings.Repeat("🌿", maxHomepageSubtitle), "", strings.Repeat("🌿", maxHomepageSubtitle), maxHomepageSubtitle},
	} {
		t.Run(test.name, func(t *testing.T) {
			got, ok := normalizeHomepageText(&test.input, test.maxLength, test.fallback)
			if !ok || got == nil || *got != test.want {
				t.Errorf("normalize %q did not return %q", test.input, test.want)
			}
		})
	}
	for _, invalid := range []string{strings.Repeat("林", maxHomepageTitle+1), "标题\n续行", "标题\r续行", "标\x00题", "标\t题", "标题\u2028续行", "标题\u2029续行"} {
		if got, ok := normalizeHomepageText(&invalid, maxHomepageTitle, defaultHomepageTitle); got != nil || ok {
			t.Errorf("accepted invalid title %q", invalid)
		}
	}
}
