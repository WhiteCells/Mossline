package user

import (
	"errors"
	"strings"
	"testing"

	"mossline/internal/platform/apperr"
	"mossline/internal/platform/database/dbtest"
)

func TestAdminLockAndSoftDeletion(t *testing.T) {
	db, lastSQL := dbtest.DryRun(t)
	if _, err := lockActiveAdmins(db); err != nil {
		t.Fatal(err)
	}
	admins := strings.ReplaceAll(lastSQL(), "`", "")
	if !strings.Contains(admins, "deleted_at IS NULL") || !strings.Contains(admins, "ORDER BY id FOR UPDATE") {
		t.Errorf("unexpected admin lock %s", admins)
	}
	if _, err := lockUser(db, 2); err != nil {
		t.Fatal(err)
	}
	user := strings.ReplaceAll(lastSQL(), "`", "")
	if !strings.Contains(user, "deleted_at IS NULL") || !strings.Contains(user, "FOR UPDATE") || strings.Contains(user, "password_hash") {
		t.Errorf("unexpected user lock %s", user)
	}

	// DryRun 不会实际修改记录，零行时应保留会话并由上层回滚
	if err := deleteUsers(db, []uint64{2}); !errors.Is(err, apperr.ErrNotFound) {
		t.Errorf("delete without affected rows returned %v", err)
	}
	deletion := strings.ReplaceAll(lastSQL(), "`", "")
	if !strings.HasPrefix(deletion, "UPDATE users SET deleted_at=") || !strings.Contains(deletion, "deleted_at IS NULL") {
		t.Errorf("unexpected user deletion %s", deletion)
	}
}
