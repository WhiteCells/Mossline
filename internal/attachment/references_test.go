package attachment

import "testing"

func TestContainsAttachmentURL(t *testing.T) {
	target := "/uploads/2026/12/abc.png"
	for _, content := range []string{
		"![图](" + target + ")",
		`<img src="` + target + `">`,
		"请看 " + target + "。",
	} {
		if !containsAttachmentURL(content, target) {
			t.Fatalf("containsAttachmentURL(%q) = false", content)
		}
	}
	for _, content := range []string{
		"/uploads/2026/12/abc.png.bak",
		"/uploads/2026/12/abc.png-copy",
		"/uploads/2026/12/abc.png2",
		"/x/uploads/2026/12/abc.png",
	} {
		if containsAttachmentURL(content, target) {
			t.Fatalf("containsAttachmentURL(%q) = true", content)
		}
	}
}
