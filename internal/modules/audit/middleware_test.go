package audit

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"

	"mossline/internal/modules/auth"
)

func TestLogRequests(t *testing.T) {
	for _, tc := range []struct {
		name, method string
		status       int
		signedIn     bool
		wantLogged   bool
	}{
		{"success", http.MethodPatch, 200, true, true},
		{"anonymous", http.MethodPost, 201, false, false},
		{"read", http.MethodGet, 200, true, false},
		{"failed", http.MethodDelete, 409, true, false},
	} {
		t.Run(tc.name, func(t *testing.T) {
			router := gin.New()
			var entries []entry
			router.Use(logRequests(func(_ context.Context, e entry) error {
				entries = append(entries, e)
				return errors.New("write failed")
			}))
			router.Handle(tc.method, "/api/entry/:id", func(c *gin.Context) {
				if tc.signedIn {
					c.Set(auth.ContextUserKey, auth.User{ID: 7})
				}
				c.Status(tc.status)
			})
			req := httptest.NewRequest(tc.method, "/api/entry/24?flag=true", nil)
			req.RemoteAddr = "192.0.2.1:1234"
			req.Header.Set("User-Agent", "audit-test")
			res := httptest.NewRecorder()
			router.ServeHTTP(res, req)
			if res.Code != tc.status {
				t.Fatalf("unexpected status %d", res.Code)
			}
			if !tc.wantLogged {
				if len(entries) != 0 {
					t.Fatalf("unexpected audit entries %v", entries)
				}
				return
			}
			want := entry{actorID: 7, action: "PATCH /api/entry/:id", summary: "/api/entry/24", ip: "192.0.2.1", userAgent: "audit-test"}
			if len(entries) != 1 || entries[0] != want {
				t.Fatalf("got %v, want [%v]", entries, want)
			}
		})
	}
}
