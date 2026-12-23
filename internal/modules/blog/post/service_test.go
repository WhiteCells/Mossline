package post

import (
	"context"
	"errors"
	"slices"
	"testing"
	"time"

	"mossline/internal/modules/blog/category"
	"mossline/internal/modules/blog/tag"
	"mossline/internal/platform/apperr"
)

func TestNormalizePostPublishedAt(t *testing.T) {
	now := time.Date(2026, time.September, 2, 1, 2, 3, 456000000, time.FixedZone("CST", 8*60*60))
	nowUTC := now.UTC()
	past := nowUTC.Add(-time.Hour)
	future := nowUTC.Add(time.Hour)

	tests := []struct {
		name      string
		status    string
		input     *time.Time
		want      *time.Time
		wantError bool
	}{
		{name: "published without time uses now", status: "published", want: &nowUTC},
		{name: "published future time uses now", status: "published", input: &future, want: &nowUTC},
		{name: "published past time is preserved", status: "published", input: &past, want: &past},
		{name: "scheduled future time is preserved", status: "scheduled", input: &future, want: &future},
		{name: "scheduled without time is rejected", status: "scheduled", wantError: true},
		{name: "scheduled current time is rejected", status: "scheduled", input: &nowUTC, wantError: true},
		{name: "scheduled past time is rejected", status: "scheduled", input: &past, wantError: true},
		{name: "draft time is unchanged", status: "draft", input: &future, want: &future},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got, err := normalizePostPublishedAt(tt.status, tt.input, now)
			if tt.wantError {
				if err == nil {
					t.Fatal("normalizePostPublishedAt() accepted an invalid publication time")
				}
				return
			}
			if err != nil {
				t.Fatalf("normalizePostPublishedAt() error = %v", err)
			}
			if got == nil || tt.want == nil || !got.Equal(*tt.want) {
				t.Fatalf("normalizePostPublishedAt() = %v, want %v", got, tt.want)
			}
		})
	}
}

func TestPreparePartialUpdate(t *testing.T) {
	service := NewService(nil, time.UTC, nil)
	now := time.Date(2026, 9, 2, 1, 2, 3, 456789000, time.UTC)
	published := now.Add(-time.Hour)
	existing := Post{
		Title: "原文", Slug: "post", Content: "正文", ContentType: "markdown",
		Status: "published", PublishedAt: &published, IsTop: true, Cover: "/uploads/test.png",
		Category: &category.Category{ID: 11}, Tags: []tag.Tag{{ID: 2}, {ID: 7}},
	}
	title, top := "  新标题  ", false
	got, err := service.prepare(existing, PostInput{Title: &title, IsTop: &top}, now)
	if err != nil {
		t.Fatal(err)
	}
	if got.title != "新标题" || got.isTop || got.content != existing.Content || got.cover != existing.Cover ||
		got.publishedAt == nil || !got.publishedAt.Equal(published) || got.categoryID == nil || *got.categoryID != 11 ||
		!slices.Equal(got.tagIDs, []uint64{2, 7}) {
		t.Fatalf("partial update lost data: %+v", got)
	}

	cleared, err := service.prepare(existing, PostInput{CategoryID: "", TagIDs: []any{}}, now)
	if err != nil || cleared.categoryID != nil || len(cleared.tagIDs) != 0 {
		t.Fatalf("explicitly cleared relations = %+v, err = %v", cleared, err)
	}

	changed, err := service.prepare(existing, PostInput{CategoryID: "5", TagIDs: []any{"7", float64(7), "9"}}, now)
	if err != nil || changed.categoryID == nil || *changed.categoryID != 5 || !slices.Equal(changed.tagIDs, []uint64{7, 9}) {
		t.Fatalf("updated relations = %+v, err = %v", changed, err)
	}
	invalid := " "
	for _, req := range []PostInput{{Title: &invalid}, {Content: &invalid}, {CategoryID: "-1"}, {TagIDs: []any{float64(1.2)}}} {
		if _, err := service.prepare(existing, req, now); !errors.Is(err, apperr.ErrInvalid) {
			t.Errorf("prepare(%+v) = %v, want invalid input", req, err)
		}
	}
}

func TestReadStopsOnPublicationError(t *testing.T) {
	want := errors.New("publish failed")
	service := NewService(nil, time.UTC, func(context.Context) error { return want })
	if _, _, err := service.List(t.Context(), ListQuery{}); !errors.Is(err, want) {
		t.Errorf("List error = %v, want %v", err, want)
	}
	if _, err := service.Get(t.Context(), "post", false); !errors.Is(err, want) {
		t.Errorf("Get error = %v, want %v", err, want)
	}
}
