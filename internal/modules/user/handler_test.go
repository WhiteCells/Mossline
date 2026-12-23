package user

import (
	"encoding/json"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"

	"mossline/internal/platform/apperr"
	"mossline/internal/platform/httpx"
)

func TestUserErrorResponses(t *testing.T) {
	for _, tc := range []struct {
		err           error
		status        int
		code, message string
	}{
		{validationErrors{"role": {"不能降级或禁用最后一个管理员"}}, 422, "VALIDATION_FAILED", "请检查用户信息"},
		{ErrInvalidStatus, 422, "VALIDATION_FAILED", "用户状态不正确"},
		{ErrEmptySelection, 422, "VALIDATION_FAILED", "请选择用户"},
		{ErrDisableSelf, 409, "PROTECTED_USER", "不能禁用当前登录用户"},
		{ErrProtected, 409, "PROTECTED_USER", "不能删除当前用户或最后一个管理员"},
		{apperr.ErrConflict, 409, "CONFLICT", "用户名或邮箱已存在"},
		{apperr.ErrNotFound, 404, "NOT_FOUND", "用户不存在"},
	} {
		t.Run(tc.err.Error(), func(t *testing.T) {
			rec := httptest.NewRecorder()
			c, _ := gin.CreateTestContext(rec)
			fail(c, tc.err)
			var body httpx.Response[any]
			if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
				t.Fatal(err)
			}
			if rec.Code != tc.status || body.Code != tc.status || body.ErrorCode != tc.code || body.Msg != tc.message {
				t.Fatalf("unexpected status %d and response %s", rec.Code, rec.Body)
			}
			if fields, ok := tc.err.(validationErrors); ok {
				if len(body.Errors["role"]) != 1 || body.Errors["role"][0] != fields["role"][0] {
					t.Errorf("expected role error, got %v", body.Errors)
				}
			} else if body.Errors != nil {
				t.Errorf("unexpected field errors %v", body.Errors)
			}
		})
	}
}
