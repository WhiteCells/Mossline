package moment

import (
	"context"
	"errors"
	"testing"
	"time"

	"mossline/internal/platform/apperr"
)

func TestPrepareMomentPublicationRules(t *testing.T) {
	now := time.Date(2026, time.September, 2, 1, 2, 3, 456000000, time.FixedZone("CST", 8*60*60)).UTC()
	past := now.Add(-time.Hour)
	future := now.Add(time.Hour)

	tests := []struct {
		name       string
		status     string
		visibility string
		published  *time.Time
		want       *time.Time
		wantError  bool
	}{
		{name: "published fills missing time", status: "published", want: &now},
		{name: "published preserves provided future time", status: "published", published: &future, want: &future},
		{name: "scheduled accepts future time", status: "scheduled", published: &future, want: &future},
		{name: "scheduled rejects missing time", status: "scheduled", wantError: true},
		{name: "scheduled rejects current time", status: "scheduled", published: &now, wantError: true},
		{name: "scheduled rejects past time", status: "scheduled", published: &past, wantError: true},
		{name: "draft preserves optional time", status: "draft", published: &future, want: &future},
		{name: "private visibility is accepted", status: "draft", visibility: "private"},
		{name: "unknown visibility is rejected", status: "draft", visibility: "invalid", wantError: true},
		{name: "unknown status is rejected", status: "invalid", wantError: true},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			content := "  hello  "
			status := tt.status
			req := MomentInput{Content: &content, Status: &status, PublishedAt: dateString(tt.published)}
			if tt.visibility != "" {
				req.Visibility = &tt.visibility
			}
			got, err := prepareMoment(req, time.UTC, now)
			if tt.wantError {
				if !errors.Is(err, apperr.ErrInvalid) {
					t.Fatalf("prepareMoment() error = %v, want ErrInvalid", err)
				}
				return
			}
			if err != nil {
				t.Fatalf("prepareMoment() error = %v", err)
			}
			if tt.want == nil {
				if got.PublishedAt != nil {
					t.Fatalf("PublishedAt = %v, want nil", got.PublishedAt)
				}
			} else if got.PublishedAt == nil || !got.PublishedAt.Equal(*tt.want) {
				t.Fatalf("PublishedAt = %v, want %v", got.PublishedAt, tt.want)
			}
			if got.Content != content {
				t.Fatalf("Content = %q, want original spacing %q", got.Content, content)
			}
		})
	}
}

func TestMergeInputPreservesOmittedFields(t *testing.T) {
	published := time.Date(2026, time.September, 2, 1, 2, 3, 456789000, time.UTC)
	existing := Moment{
		Content:     "saved content",
		Status:      "scheduled",
		Visibility:  "unlisted",
		PublishedAt: &published,
	}
	req := mergeInput(existing, MomentInput{})
	if req.Content == nil || *req.Content != existing.Content ||
		req.Status == nil || *req.Status != existing.Status ||
		req.Visibility == nil || *req.Visibility != existing.Visibility ||
		req.PublishedAt == nil || *req.PublishedAt != published.Format(time.RFC3339Nano) {
		t.Fatalf("mergeInput() did not preserve existing fields: %+v", req)
	}
}

func TestListAndGetReturnPublishDueErrorsFirst(t *testing.T) {
	wantErr := errors.New("publish failed")
	service := NewService(nil, time.UTC, func(context.Context) error { return wantErr })
	if _, _, err := service.List(context.Background(), ListQuery{}); !errors.Is(err, wantErr) {
		t.Errorf("List() error = %v, want publish error", err)
	}
	if _, err := service.Get(context.Background(), 1, false); !errors.Is(err, wantErr) {
		t.Errorf("Get() error = %v, want publish error", err)
	}
}

func TestInvalidSetStatusAndDeleteNeedNoDatabase(t *testing.T) {
	service := NewService(nil, time.UTC, nil)
	if err := service.SetStatus(context.Background(), nil, "published"); !errors.Is(err, apperr.ErrInvalid) {
		t.Errorf("SetStatus() error = %v, want ErrInvalid", err)
	}
	if err := service.SetStatus(context.Background(), []uint64{1}, "unknown"); !errors.Is(err, apperr.ErrInvalid) {
		t.Errorf("SetStatus() error = %v, want ErrInvalid", err)
	}
	if err := service.Delete(context.Background(), nil); !errors.Is(err, apperr.ErrInvalid) {
		t.Errorf("Delete() error = %v, want ErrInvalid", err)
	}
}

func dateString(value *time.Time) *string {
	if value == nil {
		return nil
	}
	text := value.Format(time.RFC3339Nano)
	return &text
}
