package attachment

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"

	"mossline/internal/modules/auth"
	"mossline/internal/platform/apidoc"
	"mossline/internal/platform/config"
	"mossline/internal/platform/httpx"
)

func TestAttachmentRoutesRequireEditor(t *testing.T) {
	engine := gin.New()
	doc := apidoc.NewDocument(engine, httpx.Response[any]{})
	api := apidoc.NewRouter(engine.Group("/api"), doc)
	guards := auth.Guards{Editor: func(c *gin.Context) { c.AbortWithStatus(http.StatusForbidden) }}
	RegisterRoutes(api, NewService(nil, config.Storage{}), guards)

	for _, tc := range []struct{ method, path string }{
		{http.MethodGet, "/api/attachment"},
		{http.MethodGet, "/api/attachment/42"},
		{http.MethodPost, "/api/attachment"},
		{http.MethodPatch, "/api/attachment/42"},
		{http.MethodDelete, "/api/attachment/42"},
		{http.MethodDelete, "/api/attachment"},
	} {
		response := httptest.NewRecorder()
		engine.ServeHTTP(response, httptest.NewRequest(tc.method, tc.path, nil))
		if response.Code != http.StatusForbidden {
			t.Errorf("%s %s returned %d, want editor guard rejection", tc.method, tc.path, response.Code)
		}
	}
}
