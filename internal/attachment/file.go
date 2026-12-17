package attachment

import (
	"database/sql"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"mossline/internal/auth"
	"mossline/internal/config"
)

// publicAttachmentSQL 判断附件是否被当前公开展示的内容引用
const publicAttachmentSQL = `SELECT EXISTS (
	SELECT 1 FROM attachment_refs ar
	WHERE ar.attachment_id = ? AND ar.owner_id IS NOT NULL AND (
		(ar.owner_type = 'post' AND EXISTS (
			SELECT 1 FROM posts p WHERE p.id = ar.owner_id AND p.deleted_at IS NULL
				AND p.status = 'published' AND p.published_at IS NOT NULL AND p.published_at <= NOW(6)))
		OR (ar.owner_type = 'moment' AND EXISTS (
			SELECT 1 FROM moments m WHERE m.id = ar.owner_id AND m.deleted_at IS NULL
				AND m.status = 'published' AND m.visibility = 'public'
				AND m.published_at IS NOT NULL AND m.published_at <= NOW(6)))
		OR (ar.owner_type = 'about' AND EXISTS (
			SELECT 1 FROM about a WHERE a.id = ar.owner_id AND a.status = 'published'))
		OR (ar.owner_type = 'site' AND EXISTS (
			SELECT 1 FROM site_appearance s WHERE s.id = ar.owner_id))
		OR (ar.owner_type = 'friend' AND EXISTS (
			SELECT 1 FROM friends f WHERE f.id = ar.owner_id AND f.deleted_at IS NULL AND f.is_active = TRUE))
	)
)`

// FileHandler 按附件引用内容的发布状态提供文件访问
// 未公开附件仅允许已登录的管理员或编辑者读取
func FileHandler(db *sql.DB, storage config.Storage, sessionTTL time.Duration) gin.HandlerFunc {
	authenticator := auth.NewService(db, sessionTTL)
	baseDir := filepath.Clean(storage.LocalDirectory)
	return func(c *gin.Context) {
		key := strings.TrimPrefix(c.Param("filepath"), "/")
		if key == "" || strings.Contains(key, "..") {
			c.Status(http.StatusNotFound)
			return
		}
		ctx := c.Request.Context()
		var id uint64
		err := db.QueryRowContext(ctx, "SELECT id FROM attachments WHERE storage_key = ? AND deleted_at IS NULL", key).Scan(&id)
		if err == sql.ErrNoRows {
			c.Status(http.StatusNotFound)
			return
		}
		if err != nil {
			c.Status(http.StatusInternalServerError)
			return
		}
		var public bool
		if err := db.QueryRowContext(ctx, publicAttachmentSQL, id).Scan(&public); err != nil {
			c.Status(http.StatusInternalServerError)
			return
		}
		if !public {
			user, err := authenticator.Authenticate(ctx, auth.RequestToken(c))
			if err != nil || (user.Role != "admin" && user.Role != "editor") {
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
