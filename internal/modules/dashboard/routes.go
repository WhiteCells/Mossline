package dashboard

import (
	"mossline/internal/modules/auth"
	"mossline/internal/platform/apidoc"
	"mossline/internal/platform/httpx"
)

// RegisterRoutes 注册控制台接口，允许管理员和编辑者访问
func RegisterRoutes(api *apidoc.Router, service *Service, guards auth.Guards) {
	api.GET("/dashboard", apidoc.Operation{
		Summary:   "获取控制台统计",
		Tag:       "控制台",
		Output:    httpx.Response[Overview]{},
		Protected: true,
	}, guards.Editor, handleOverview(service.Overview))
}
