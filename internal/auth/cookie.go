package auth

import (
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

const fileAccessCookie = "mossline_file_access"

// setFileAccessCookie 写入仅用于读取附件的会话 Cookie，供浏览器图片请求携带
func setFileAccessCookie(c *gin.Context, token string, ttl time.Duration) {
	secure := c.Request.TLS != nil || strings.EqualFold(c.GetHeader("X-Forwarded-Proto"), "https")
	http.SetCookie(c.Writer, &http.Cookie{
		Name:     fileAccessCookie,
		Value:    token,
		Path:     "/",
		MaxAge:   int(ttl / time.Second),
		HttpOnly: true,
		Secure:   secure,
		SameSite: http.SameSiteLaxMode,
	})
}

// clearFileAccessCookie 移除附件访问 Cookie
func clearFileAccessCookie(c *gin.Context) {
	secure := c.Request.TLS != nil || strings.EqualFold(c.GetHeader("X-Forwarded-Proto"), "https")
	http.SetCookie(c.Writer, &http.Cookie{
		Name:     fileAccessCookie,
		Value:    "",
		Path:     "/",
		MaxAge:   -1,
		HttpOnly: true,
		Secure:   secure,
		SameSite: http.SameSiteLaxMode,
	})
}

// RequestToken 优先读取 Authorization 令牌，其次读取附件访问 Cookie
func RequestToken(c *gin.Context) string {
	if token := BearerToken(c); token != "" {
		return token
	}
	value, err := c.Cookie(fileAccessCookie)
	if err != nil {
		return ""
	}
	return strings.TrimSpace(value)
}
