package site

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"

	"mossline/internal/modules/auth"
	"mossline/internal/platform/apidoc"
	"mossline/internal/platform/httpx"
)

func TestSiteRouteGuards(t *testing.T) {
	engine := gin.New()
	doc := apidoc.NewDocument(engine, httpx.Response[any]{})
	api := apidoc.NewRouter(engine.Group("/api"), doc)

	var called string
	guard := func(name string) gin.HandlerFunc {
		return func(c *gin.Context) {
			called = name
			c.Abort()
		}
	}
	RegisterRoutes(api, NewService(nil), auth.Guards{
		Optional: guard("optional"),
		Editor:   guard("editor"),
		Admin:    guard("admin"),
	})

	for _, tc := range []struct{ method, path, want string }{
		{http.MethodGet, "/api/about", "optional"},
		{http.MethodPut, "/api/about", "editor"},
		{http.MethodPut, "/api/site/appearance", "admin"},
	} {
		called = ""
		engine.ServeHTTP(httptest.NewRecorder(), httptest.NewRequest(tc.method, tc.path, nil))
		if called != tc.want {
			t.Errorf("%s %s used guard %q, want %q", tc.method, tc.path, called, tc.want)
		}
	}
}
