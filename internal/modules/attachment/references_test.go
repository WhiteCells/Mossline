package attachment

import (
	"errors"
	"testing"
	"time"

	"mossline/internal/platform/database/dbtest"
)

func TestReferencesRejectUnknownOwner(t *testing.T) {
	ctx := t.Context()
	if err := ClearReferences(ctx, nil, "unknown", 42); !errors.Is(err, ErrInvalid) {
		t.Errorf("ClearReferences error = %v, want ErrInvalid", err)
	}
	if _, err := ListByOwner(ctx, nil, "unknown", 42); !errors.Is(err, ErrInvalid) {
		t.Errorf("ListByOwner error = %v, want ErrInvalid", err)
	}
	if err := SyncReferences(ctx, nil, "unknown", 42, "", "", ""); !errors.Is(err, ErrInvalid) {
		t.Errorf("SyncReferences error = %v, want ErrInvalid", err)
	}
}

func TestBatchReferencesPreserveEmptyLists(t *testing.T) {
	ctx := t.Context()
	if items, err := ListByOwners(ctx, nil, "moment", nil); err != nil || len(items) != 0 {
		t.Fatalf("empty page returned %v, %v", items, err)
	}
	db, _ := dbtest.DryRun(t)
	files, err := ListByOwners(ctx, db, "moment", []uint64{1, 2})
	if err != nil {
		t.Fatal(err)
	}
	for _, id := range []uint64{1, 2} {
		if files[id] == nil || len(files[id]) != 0 {
			t.Errorf("moment %d expected an empty attachment array, got %#v", id, files[id])
		}
	}

	items := []Attachment{{ID: 1, OriginalName: "图.png", CreatedAt: time.Now()}}
	s := Service{db: db}
	if err := s.populateAttachments(ctx, items); err != nil {
		t.Fatal(err)
	}
	item := items[0]
	if item.Name != item.OriginalName || !item.UpdatedAt.Equal(item.CreatedAt) || item.References == nil {
		t.Errorf("unexpected attachment without references: %+v", item)
	}
}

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
