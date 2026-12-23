package user

import (
	"errors"
	"slices"
	"testing"
)

func TestServiceValidation(t *testing.T) {
	service := NewService(nil)
	_, err := service.Create(t.Context(), CreateRequest{})
	var fields validationErrors
	if !errors.As(err, &fields) || len(fields) != 4 {
		t.Fatalf("Create returned %v, fields = %v", err, fields)
	}
	for _, field := range []string{"username", "email", "nickname", "password"} {
		if len(fields[field]) == 0 {
			t.Errorf("missing validation error for %s", field)
		}
	}
	if _, err := service.SetStatus(t.Context(), 1, 2, "unknown"); !errors.Is(err, ErrInvalidStatus) {
		t.Errorf("SetStatus accepted unknown status: %v", err)
	}
	if _, err := service.SetStatus(t.Context(), 1, 1, "disabled"); !errors.Is(err, ErrDisableSelf) {
		t.Errorf("SetStatus allowed disabling the current user: %v", err)
	}
	if err := service.Delete(t.Context(), 1, nil); !errors.Is(err, ErrEmptySelection) {
		t.Errorf("Delete accepted empty selection: %v", err)
	}
}

func TestUpdateProtection(t *testing.T) {
	current := User{ID: 1, Username: "admin", Nickname: "Admin", Email: "admin@example.com", Role: "admin", Status: "active"}
	disabled, editor, blank, invalid := "disabled", "editor", "", "invalid"
	for _, tc := range []struct {
		name      string
		actorID   uint64
		lastAdmin bool
		input     UpdateRequest
		want      []string
	}{
		{"omitted fields and empty password", 1, true, UpdateRequest{Password: &blank}, nil},
		{"self disable", 1, false, UpdateRequest{Status: &disabled}, []string{"status"}},
		{"self disable last admin", 1, true, UpdateRequest{Status: &disabled}, []string{"role", "status"}},
		{"demote last admin", 1, true, UpdateRequest{Role: &editor}, []string{"role"}},
		{"demote with another admin", 1, false, UpdateRequest{Role: &editor}, nil},
		{"disable another admin", 2, false, UpdateRequest{Status: &disabled}, nil},
		{"invalid fields", 1, false, UpdateRequest{Nickname: &blank, Email: &invalid, Password: &invalid}, []string{"nickname", "email", "password"}},
	} {
		t.Run(tc.name, func(t *testing.T) {
			err := validateUpdate(tc.actorID, current, tc.input, tc.lastAdmin)
			if len(tc.want) == 0 {
				if err != nil {
					t.Fatalf("unexpected validation error: %v", err)
				}
				return
			}
			var fields validationErrors
			if !errors.As(err, &fields) || len(fields) != len(tc.want) {
				t.Fatalf("error = %v, fields = %v, want %v", err, fields, tc.want)
			}
			for _, field := range tc.want {
				if len(fields[field]) == 0 {
					t.Errorf("missing validation error for %s", field)
				}
			}
		})
	}
}

func TestDeletionTargets(t *testing.T) {
	admins := map[uint64]bool{1: true, 2: true}
	for _, ids := range [][]uint64{{1}, {3, 1}, {2, 3, 1}} {
		if _, err := deletionTargets(1, ids, admins); !errors.Is(err, ErrProtected) {
			t.Errorf("accepted deletion of current user in %v: %v", ids, err)
		}
	}
	if _, err := deletionTargets(3, []uint64{1, 2}, admins); !errors.Is(err, ErrProtected) {
		t.Errorf("accepted deleting all admins: %v", err)
	}
	ids, err := deletionTargets(1, []uint64{2, 4, 2, 4}, admins)
	if err != nil || !slices.Equal(ids, []uint64{2, 4}) {
		t.Fatalf("deleting repeated ids returned %v, %v", ids, err)
	}
}
