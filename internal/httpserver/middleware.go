package httpserver

import (
	"net/http"
	"time"

	corslib "github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"

	"mossline/internal/config"
	"mossline/internal/httpx"
)

// recovery 将处理请求时的异常转换为统一的服务错误响应
func recovery() gin.HandlerFunc {
	return gin.CustomRecovery(func(c *gin.Context, _ any) {
		httpx.Failure(c, http.StatusInternalServerError, "INTERNAL_ERROR", "服务发生异常", nil)
	})
}

// securityHeaders 为响应添加内容类型、嵌入页面和浏览器权限限制
func securityHeaders() gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Header("X-Content-Type-Options", "nosniff")
		c.Header("X-Frame-Options", "DENY")
		c.Header("Referrer-Policy", "strict-origin-when-cross-origin")
		c.Header("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
		c.Next()
	}
}

// cors 使用标准 CORS 中间件处理来源白名单和预检请求
func cors(cfg config.CORS) gin.HandlerFunc {
	options := corslib.Config{
		AllowOrigins:     cfg.AllowedOrigins,
		AllowMethods:     []string{http.MethodGet, http.MethodHead, http.MethodPost, http.MethodPut, http.MethodPatch, http.MethodDelete, http.MethodOptions},
		AllowHeaders:     []string{"Authorization", "Content-Type", "Accept"},
		AllowCredentials: cfg.AllowCredentials,
		MaxAge:           12 * time.Hour,
	}
	for _, origin := range cfg.AllowedOrigins {
		if origin == "*" {
			options.AllowAllOrigins = true
			options.AllowOrigins = nil
			break
		}
	}
	return corslib.New(options)
}
