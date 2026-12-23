package app_test

import (
	"encoding/json"
	"maps"
	"net/http"
	"net/http/httptest"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"

	"mossline/internal/app"
	"mossline/internal/platform/config"
)

func TestModuleContracts(t *testing.T) {
	router := gin.New()
	data, err := app.RegisterRoutes(router, nil, config.Config{}, time.Time{}).JSON()
	if err != nil {
		t.Fatal(err)
	}
	type schema struct {
		Ref        string `json:"$ref"`
		Properties map[string]json.RawMessage
	}
	var spec struct {
		Paths map[string]struct {
			Get struct {
				Parameters []struct{ Name, In string }
				Security   []map[string][]string
			}
			Post struct {
				RequestBody struct {
					Content map[string]struct{ Schema schema }
				}
			}
		}
		Components struct{ Schemas map[string]schema }
	}
	if err := json.Unmarshal(data, &spec); err != nil {
		t.Fatal(err)
	}

	const common = "page size search sort order status"
	for _, tc := range []struct{ path, query, body string }{
		{"/api/category", common, "name slug description parent_id sort activate"},
		{"/api/tag", common, "name slug description activate"},
		{"/api/friend", common, "name uri logo desc group sort activate"},
		{"/api/moment", common, "content status visibility published_at attachment_relation_key"},
		{
			"/api/post", common + " category tag date_from date_to",
			"title slug desc cover category_id tag_ids content content_type status is_top " +
				"published_at seo_title seo_description attachment_relation_key",
		},
	} {
		t.Run(tc.path, func(t *testing.T) {
			path := spec.Paths[tc.path]
			var query []string
			for _, param := range path.Get.Parameters {
				if param.In == "query" {
					query = append(query, param.Name)
				}
			}
			checkFields(t, "GET query", query, tc.query)
			input := path.Post.RequestBody.Content["application/json"].Schema
			if input.Ref != "" {
				input = spec.Components.Schemas[strings.TrimPrefix(input.Ref, "#/components/schemas/")]
			}
			checkFields(t, "POST body", slices.Collect(maps.Keys(input.Properties)), tc.body)
		})
	}
	for _, path := range []string{"/api/dashboard", "/api/admin/dashboard"} {
		security := spec.Paths[path].Get.Security
		if len(security) != 1 || security[0]["bearerAuth"] == nil {
			t.Errorf("%s must require bearerAuth", path)
		}
		rec := httptest.NewRecorder()
		router.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, path, nil))
		if rec.Code != http.StatusUnauthorized {
			t.Errorf("anonymous GET %s returned %d, want 401", path, rec.Code)
		}
	}
}

func checkFields(t *testing.T, label string, got []string, fields string) {
	t.Helper()
	want := strings.Fields(fields)
	slices.Sort(got)
	slices.Sort(want)
	if !slices.Equal(got, want) {
		t.Errorf("%s fields = %v, want %v", label, got, want)
	}
}
