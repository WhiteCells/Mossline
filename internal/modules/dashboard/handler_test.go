package dashboard

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"

	"mossline/internal/platform/httpx"
)

func TestOverviewErrors(t *testing.T) {
	for _, tc := range []struct {
		err     error
		message string
	}{
		{errors.New("stats"), "无法读取控制台统计"},
		{errRecentPosts, "无法读取近期文章"},
		{errStorage, "无法读取附件存储统计"},
		{errOperations, "无法读取操作记录"},
	} {
		t.Run(tc.err.Error(), func(t *testing.T) {
			router := gin.New()
			router.GET("/dashboard", handleOverview(func(context.Context) (Overview, error) {
				return Overview{}, fmt.Errorf("%w: database error", tc.err)
			}))
			res := httptest.NewRecorder()
			router.ServeHTTP(res, httptest.NewRequest(http.MethodGet, "/dashboard", nil))
			var body httpx.Response[any]
			if err := json.Unmarshal(res.Body.Bytes(), &body); err != nil {
				t.Fatal(err)
			}
			if res.Code != 500 || body.Code != res.Code || body.Data != nil || body.ErrorCode != "INTERNAL_ERROR" || body.Msg != tc.message {
				t.Fatalf("unexpected error response %d %s", res.Code, res.Body.String())
			}
		})
	}
}
