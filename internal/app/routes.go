package app

import (
	"context"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"mossline/internal/modules/attachment"
	"mossline/internal/modules/audit"
	"mossline/internal/modules/auth"
	"mossline/internal/modules/blog/category"
	"mossline/internal/modules/blog/post"
	"mossline/internal/modules/blog/tag"
	"mossline/internal/modules/dashboard"
	"mossline/internal/modules/friend"
	"mossline/internal/modules/moment"
	"mossline/internal/modules/site"
	"mossline/internal/modules/user"
	"mossline/internal/platform/apidoc"
	"mossline/internal/platform/config"
	"mossline/internal/platform/httpx"
)

// RegisterRoutes 组装业务依赖和路由，服务与离线文档导出共用同一份接口定义
// 构造服务时不执行查询，文档导出时可传入空数据库
func RegisterRoutes(router *gin.Engine, db *gorm.DB, cfg config.Config, started time.Time) *apidoc.Document {
	sessions := auth.NewService(db, cfg.Auth.SessionTTL)
	guards := auth.NewGuards(sessions)
	files := attachment.NewService(db, cfg.Storage)
	if strings.HasPrefix(cfg.Storage.PublicURLPrefix, "/") {
		prefix := strings.TrimRight(cfg.Storage.PublicURLPrefix, "/")
		router.Match([]string{http.MethodGet, http.MethodHead}, prefix+"/*filepath", attachment.FileHandler(files, sessions))
	}

	// 保留读取文章或动态时同时发布两类到期内容的行为，两个模块使用同一截止时间
	publishDue := func(ctx context.Context) error {
		now := time.Now().UTC()
		if err := post.PublishDue(ctx, db, now); err != nil {
			return err
		}
		return moment.PublishDue(ctx, db, now)
	}
	posts := post.NewService(db, cfg.Database.Location, publishDue)
	moments := moment.NewService(db, cfg.Database.Location, publishDue)
	overview := dashboard.NewService(db, posts, started)

	doc := apidoc.NewDocument(router, httpx.Response[any]{})
	root := apidoc.NewRouter(router.Group(""), doc)
	root.GET("/healthz", apidoc.Operation{
		Summary:         "服务及数据库健康检查",
		Tag:             "系统",
		Output:          HealthResponse{},
		FailureStatuses: []int{503},
	}, health(db))

	api := root.Group("/api", audit.Middleware(db))
	auth.RegisterRoutes(api, sessions, guards)
	category.RegisterRoutes(api, category.NewService(db), guards)
	tag.RegisterRoutes(api, tag.NewService(db), guards)
	friend.RegisterRoutes(api, friend.NewService(db), guards)
	post.RegisterRoutes(api, posts, guards)
	moment.RegisterRoutes(api, moments, guards)
	site.RegisterRoutes(api, site.NewService(db), guards)
	attachment.RegisterRoutes(api, files, guards)
	dashboard.RegisterRoutes(api, overview, guards)

	admin := api.Group("/admin")
	dashboard.RegisterRoutes(admin, overview, guards)
	user.RegisterRoutes(admin, user.NewService(db), guards)
	return doc
}
