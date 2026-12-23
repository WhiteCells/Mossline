package category

import (
	"errors"
	"testing"

	"mossline/internal/platform/apperr"
)

func TestSaveRejectsInvalidParent(t *testing.T) {
	name, slug := "分类", "category"
	service := NewService(nil)
	for _, parent := range []any{"7", float64(7), "invalid", float64(-1)} {
		_, err := service.Save(t.Context(), 7, CategoryInput{Name: &name, Slug: &slug, ParentID: parent})
		if !errors.Is(err, apperr.ErrInvalid) {
			t.Errorf("parent %v: error = %v, want invalid input", parent, err)
		}
	}
}
