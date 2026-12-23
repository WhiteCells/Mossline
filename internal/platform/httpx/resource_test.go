package httpx

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"slices"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"
)

func TestResourceIDs(t *testing.T) {
	r := gin.New()
	handle := func(c *gin.Context) {
		if ids, ok := ResourceIDs(c); ok {
			Success(c, ids)
		}
	}
	r.DELETE("/items/:id", handle)
	r.DELETE("/items", handle)
	for _, tc := range []struct {
		path, body string
		status     int
		code       string
		ids        []uint64
	}{
		{"/items/5", "", 200, "", []uint64{5}},
		{"/items/0", "", 400, "INVALID_ID", nil},
		{"/items", `{"ids":["2",1,2]}`, 200, "", []uint64{2, 1}},
		{"/items", `{"ids":[0]}`, 422, "VALIDATION_FAILED", nil},
		{"/items", `{"ids":[]}`, 422, "VALIDATION_FAILED", nil},
		{"/items", `{"ids":`, 400, "INVALID_JSON", nil},
	} {
		rec := httptest.NewRecorder()
		r.ServeHTTP(rec, httptest.NewRequest(http.MethodDelete, tc.path, strings.NewReader(tc.body)))
		var body Response[[]uint64]
		if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
			t.Fatal(err)
		}
		if rec.Code != tc.status || body.ErrorCode != tc.code || !slices.Equal(body.Data, tc.ids) {
			t.Errorf("DELETE %s %q returned %d %s", tc.path, tc.body, rec.Code, rec.Body)
		}
	}
}
