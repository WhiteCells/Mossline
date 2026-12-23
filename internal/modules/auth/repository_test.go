package auth

import (
	"strings"
	"testing"
	"time"

	"mossline/internal/platform/database/dbtest"
)

func TestIdentityQueries(t *testing.T) {
	db, lastSQL := dbtest.DryRun(t)
	service := NewService(db, time.Hour)
	if _, _, err := service.loginUser(t.Context(), "example"); err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(lastSQL(), "u.password_hash") || !strings.Contains(lastSQL(), "u.deleted_at IS NULL") {
		t.Errorf("unexpected login query %s", lastSQL())
	}

	if _, err := service.sessionUser(t.Context(), "example", time.Now()); err != nil {
		t.Fatal(err)
	}
	if strings.Contains(lastSQL(), "password_hash") || !strings.Contains(lastSQL(), "u.deleted_at IS NULL") ||
		!strings.Contains(lastSQL(), "sessions.expires_at >") || !strings.Contains(lastSQL(), "sessions.token_hash =") {
		t.Errorf("unexpected session query %s", lastSQL())
	}
}
