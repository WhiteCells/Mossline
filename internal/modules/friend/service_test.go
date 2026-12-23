package friend

import (
	"errors"
	"testing"

	"mossline/internal/platform/apperr"
)

func TestSaveValidatesLinkAndLogo(t *testing.T) {
	name, link, relative := "友链", "https://example.com", "/logo.png"
	service := NewService(nil)
	for _, req := range []FriendInput{
		{URI: &link},
		{Name: &name, URI: &relative},
		{Name: &name, URI: &link, Logo: &relative},
	} {
		if _, err := service.Save(t.Context(), 0, req); !errors.Is(err, apperr.ErrInvalid) {
			t.Errorf("Save(%+v) = %v, want invalid input", req, err)
		}
	}
}
