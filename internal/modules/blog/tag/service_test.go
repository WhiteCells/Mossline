package tag

import (
	"errors"
	"testing"

	"mossline/internal/platform/apperr"
)

func TestSaveRequiresNameAndSlug(t *testing.T) {
	name, slug, badSlug := "标签", "tag", "invalid slug"
	service := NewService(nil)
	for _, req := range []TagInput{
		{Name: &name},
		{Slug: &slug},
		{Name: &name, Slug: &badSlug},
	} {
		if _, err := service.Save(t.Context(), 0, req); !errors.Is(err, apperr.ErrInvalid) {
			t.Errorf("Save(%+v) = %v, want invalid input", req, err)
		}
	}
}
