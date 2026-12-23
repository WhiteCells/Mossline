package blog

import "testing"

func TestValidSlug(t *testing.T) {
	for _, value := range []string{"hello-world", "go-语言", "post-2026"} {
		if !ValidSlug(value) {
			t.Fatalf("ValidSlug(%q) = false", value)
		}
	}
	for _, value := range []string{"", "Uppercase", "white space", "-leading", "trailing-", "../escape"} {
		if ValidSlug(value) {
			t.Fatalf("ValidSlug(%q) = true", value)
		}
	}
}
