package dashboard

import (
	"context"
	"errors"
	"net/http"

	"github.com/gin-gonic/gin"

	"mossline/internal/platform/httpx"
)

func handleOverview(load func(context.Context) (Overview, error)) gin.HandlerFunc {
	return func(c *gin.Context) {
		data, err := load(c.Request.Context())
		if err != nil {
			message := "无法读取控制台统计"
			switch {
			case errors.Is(err, errRecentPosts):
				message = "无法读取近期文章"
			case errors.Is(err, errStorage):
				message = "无法读取附件存储统计"
			case errors.Is(err, errOperations):
				message = "无法读取操作记录"
			}
			httpx.Failure(c, http.StatusInternalServerError, "INTERNAL_ERROR", message, nil)
			return
		}
		httpx.Success(c, data)
	}
}
