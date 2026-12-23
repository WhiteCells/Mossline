package audit

import (
	"context"
	"net/http"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"mossline/internal/modules/auth"
)

// Middleware 在请求完成后记录已登录用户成功执行的非 GET 操作
func Middleware(db *gorm.DB) gin.HandlerFunc {
	return logRequests(func(ctx context.Context, e entry) error {
		return insert(ctx, db, e)
	})
}

func logRequests(write func(context.Context, entry) error) gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Next()
		if c.Request.Method == http.MethodGet || c.Writer.Status() >= 400 {
			return
		}
		user, ok := auth.CurrentUser(c)
		if !ok {
			return
		}
		// 审计失败不影响已完成的业务请求
		_ = write(c.Request.Context(), entry{
			actorID:   user.ID,
			action:    c.Request.Method + " " + c.FullPath(),
			summary:   c.Request.URL.Path,
			ip:        c.ClientIP(),
			userAgent: c.Request.UserAgent(),
		})
	}
}
