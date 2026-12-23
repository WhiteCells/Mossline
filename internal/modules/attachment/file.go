package attachment

import (
	"errors"
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"github.com/gin-gonic/gin"

	"mossline/internal/modules/auth"
)

// FileHandler 按附件引用内容的发布状态提供文件访问
// 未公开附件仅允许已登录的管理员或编辑者读取
func FileHandler(service *Service, authenticator *auth.Service) gin.HandlerFunc {
	baseDir := filepath.Clean(service.storage.LocalDirectory)
	return func(c *gin.Context) {
		key := strings.TrimPrefix(c.Param("filepath"), "/")
		if key == "" || strings.Contains(key, "..") {
			c.Status(http.StatusNotFound)
			return
		}
		ctx := c.Request.Context()
		public, err := service.fileVisibility(ctx, key)
		if errors.Is(err, ErrNotFound) {
			c.Status(http.StatusNotFound)
			return
		}
		if err != nil {
			c.Status(http.StatusInternalServerError)
			return
		}
		if !public {
			user, err := authenticator.Authenticate(ctx, auth.RequestToken(c))
			if err != nil || !auth.CanEdit(user) {
				c.Status(http.StatusNotFound)
				return
			}
		}
		fullPath := filepath.Join(baseDir, filepath.FromSlash(key))
		relative, err := filepath.Rel(baseDir, fullPath)
		if err != nil || relative == ".." || strings.HasPrefix(relative, ".."+string(os.PathSeparator)) {
			c.Status(http.StatusNotFound)
			return
		}
		c.Header("Cache-Control", "private, no-cache")
		c.File(fullPath)
	}
}
