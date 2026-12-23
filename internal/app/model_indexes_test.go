package app

import (
	"strings"
	"testing"

	"gorm.io/gorm"
	"gorm.io/gorm/schema"

	"mossline/internal/platform/database/dbtest"
)

// modelSchemas 在同一个 GORM 实例中解析全部模型，使反向关联在核对外键前注册完毕
func modelSchemas(t *testing.T) []*schema.Schema {
	t.Helper()
	db, _ := dbtest.DryRun(t)
	var schemas []*schema.Schema
	for _, model := range models() {
		stmt := &gorm.Statement{DB: db}
		if err := stmt.Parse(model); err != nil {
			t.Fatal(err)
		}
		schemas = append(schemas, stmt.Schema)
	}
	return schemas
}

func TestModelForeignKeys(t *testing.T) {
	type foreignKey struct{ from, to, onDelete string }
	want := map[string]foreignKey{
		"fk_sessions_user":              {"sessions.user_id", "users.id", "CASCADE"},
		"fk_categories_parent":          {"categories.parent_id", "categories.id", "SET NULL"},
		"fk_posts_author":               {"posts.author_id", "users.id", "RESTRICT"},
		"fk_posts_category":             {"posts.category_id", "categories.id", "SET NULL"},
		"fk_post_tags_post":             {"post_tags.post_id", "posts.id", "CASCADE"},
		"fk_post_tags_tag":              {"post_tags.tag_id", "tags.id", "CASCADE"},
		"fk_moments_user":               {"moments.user_id", "users.id", "RESTRICT"},
		"fk_about_updated_by":           {"about.updated_by", "users.id", "SET NULL"},
		"fk_attachments_user":           {"attachments.user_id", "users.id", "SET NULL"},
		"fk_attachment_refs_attachment": {"attachment_refs.attachment_id", "attachments.id", "CASCADE"},
		"fk_audit_logs_actor":           {"audit_logs.actor_id", "users.id", "SET NULL"},
	}
	for _, table := range modelSchemas(t) {
		for _, rel := range table.Relationships.Relations {
			fk := rel.ParseConstraint()
			if fk == nil || fk.Schema != table {
				continue
			}
			if len(fk.ForeignKeys) != 1 || len(fk.References) != 1 || fk.ReferenceSchema == nil {
				t.Errorf("expected a single-column foreign key for %s", fk.Name)
				continue
			}
			got := foreignKey{
				from:     table.Table + "." + fk.ForeignKeys[0].DBName,
				to:       fk.ReferenceSchema.Table + "." + fk.References[0].DBName,
				onDelete: fk.OnDelete,
			}
			if expected := want[fk.Name]; got != expected {
				t.Errorf("foreign key %s = %+v, want %+v", fk.Name, got, expected)
			}
			delete(want, fk.Name)
		}
	}
	for name := range want {
		t.Errorf("missing foreign key %s", name)
	}
}

// TestModelIndexesAndChecks 核对原库的索引名、类型、列顺序和单例表约束
func TestModelIndexesAndChecks(t *testing.T) {
	wantIndexes := map[string]string{
		"users.uq_users_username":                        "UNIQUE username",
		"users.uq_users_email":                           "UNIQUE email",
		"users.idx_users_status_deleted":                 "status,deleted_at",
		"users.idx_users_role_deleted":                   "role,deleted_at",
		"users.idx_users_created_at":                     "created_at",
		"sessions.uq_sessions_token_hash":                "UNIQUE token_hash",
		"sessions.idx_sessions_user_expires":             "user_id,expires_at",
		"sessions.idx_sessions_expires_at":               "expires_at",
		"categories.uq_categories_name":                  "UNIQUE name",
		"categories.uq_categories_slug":                  "UNIQUE slug",
		"categories.idx_categories_parent_sort":          "parent_id,sort_order",
		"categories.idx_categories_status_sort_deleted":  "status,sort_order,deleted_at",
		"tags.uq_tags_name":                              "UNIQUE name",
		"tags.uq_tags_slug":                              "UNIQUE slug",
		"tags.idx_tags_status_deleted":                   "status,deleted_at",
		"tags.idx_tags_created_at":                       "created_at",
		"posts.uq_posts_slug":                            "UNIQUE slug",
		"posts.idx_posts_author_deleted":                 "author_id,deleted_at",
		"posts.idx_posts_category_status":                "category_id,status,deleted_at",
		"posts.idx_posts_status_published":               "status,published_at,deleted_at",
		"posts.idx_posts_top_published":                  "is_top,published_at,deleted_at",
		"posts.idx_posts_updated_at":                     "updated_at",
		"posts.ft_posts_title_description":               "FULLTEXT title,description",
		"post_tags.idx_post_tags_tag_post":               "tag_id,post_id",
		"moments.idx_moments_user_deleted":               "user_id,deleted_at",
		"moments.idx_moments_status_published":           "status,published_at,deleted_at",
		"moments.idx_moments_visibility_published":       "visibility,published_at,deleted_at",
		"friends.uq_friends_url":                         "UNIQUE url",
		"friends.idx_friends_active_sort_deleted":        "is_active,sort_order,deleted_at",
		"friends.idx_friends_group_sort":                 "group_name,sort_order",
		"attachments.uq_attachments_storage_key":         "UNIQUE storage_key",
		"attachments.idx_attachments_user_created":       "user_id,created_at",
		"attachments.idx_attachments_mime_created":       "mime_type,created_at",
		"attachments.idx_attachments_deleted_created":    "deleted_at,created_at",
		"attachment_refs.uq_attachment_refs_relation":    "UNIQUE attachment_id,owner_type,owner_id,relation_key",
		"attachment_refs.idx_attachment_refs_owner":      "owner_type,owner_id,relation_key",
		"attachment_refs.idx_attachment_refs_attachment": "attachment_id",
		"audit_logs.idx_audit_logs_actor_created":        "actor_id,created_at",
		"audit_logs.idx_audit_logs_resource_created":     "resource_type,resource_id,created_at",
		"audit_logs.idx_audit_logs_action_created":       "action,created_at",
		"audit_logs.idx_audit_logs_created_at":           "created_at",
	}
	wantChecks := map[string]string{
		"about.chk_about_singleton":                     "id = 1",
		"site_appearance.chk_site_appearance_singleton": "id = 1",
	}

	for _, table := range modelSchemas(t) {
		for _, idx := range table.ParseIndexes() {
			key := table.Table + "." + idx.Name
			columns := make([]string, len(idx.Fields))
			for i, field := range idx.Fields {
				columns[i] = field.DBName
			}
			got := strings.TrimSpace(idx.Class + " " + strings.Join(columns, ","))
			if want := wantIndexes[key]; got != want {
				t.Errorf("index %s = %q, want %q", key, got, want)
			}
			delete(wantIndexes, key)
		}
		for name, check := range table.ParseCheckConstraints() {
			key := table.Table + "." + name
			if want := wantChecks[key]; check.Constraint != want {
				t.Errorf("check %s = %q, want %q", key, check.Constraint, want)
			}
			delete(wantChecks, key)
		}
	}
	for key := range wantIndexes {
		t.Errorf("missing index %s", key)
	}
	for key := range wantChecks {
		t.Errorf("missing check %s", key)
	}
}
