package database

import "testing"

func TestOrderByUsesAllowList(t *testing.T) {
	allowed := map[string]string{"name": "t.name"}
	if got := OrderBy("name", "asc", "t.created_at", allowed); got != "t.name ASC" {
		t.Fatalf("OrderBy = %q", got)
	}
	if got := OrderBy("name; DROP TABLE users", "desc", "t.created_at", allowed); got != "t.created_at DESC" {
		t.Fatalf("unsafe sort was not rejected: %q", got)
	}
}
