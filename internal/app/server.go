package app

import (
	"fmt"
	"net/http"
	"os"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"mossline/internal/platform/config"
	"mossline/internal/platform/httpx"
	"mossline/internal/platform/middleware"
)

// NewServer 装配 HTTP 服务、中间件、静态附件和 Huma 默认文档页面
// 数据库连接及服务启停由调用方管理
func NewServer(cfg config.Config, db *gorm.DB, started time.Time) (*http.Server, error) {
	if cfg.Environment == config.Production {
		gin.SetMode(gin.ReleaseMode)
	}
	router := gin.New()
	if err := router.SetTrustedProxies(nil); err != nil {
		return nil, fmt.Errorf("trusted proxies: %w", err)
	}
	router.Use(gin.Logger(), middleware.Recovery(), middleware.SecurityHeaders(), middleware.CORS(cfg.CORS))
	if err := os.MkdirAll(cfg.Storage.LocalDirectory, 0750); err != nil {
		return nil, fmt.Errorf("upload directory: %w", err)
	}
	doc := RegisterRoutes(router, db, cfg, started)
	if err := doc.Mount(router); err != nil {
		return nil, fmt.Errorf("API documentation: %w", err)
	}
	router.NoRoute(func(c *gin.Context) {
		httpx.Failure(c, http.StatusNotFound, "ROUTE_NOT_FOUND", "接口不存在", nil)
	})
	router.NoMethod(func(c *gin.Context) {
		httpx.Failure(c, http.StatusMethodNotAllowed, "METHOD_NOT_ALLOWED", "请求方法不受支持", nil)
	})
	return &http.Server{
		Addr:              cfg.Server.Address,
		Handler:           router,
		ReadTimeout:       cfg.Server.ReadTimeout,
		WriteTimeout:      cfg.Server.WriteTimeout,
		ReadHeaderTimeout: 10 * time.Second,
		IdleTimeout:       60 * time.Second,
		MaxHeaderBytes:    1 << 20,
	}, nil
}
