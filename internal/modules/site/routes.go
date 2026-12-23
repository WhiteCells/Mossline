package site

import (
	"mossline/internal/modules/auth"
	"mossline/internal/platform/apidoc"
	"mossline/internal/platform/httpx"
)

// RegisterRoutes 允许编辑者维护关于页，外观配置仅限管理员修改
func RegisterRoutes(api *apidoc.Router, service *Service, guards auth.Guards) {
	handler := NewHandler(service)
	api.GET("/about", apidoc.Operation{
		Summary:      "获取关于页面",
		Tag:          "关于",
		Output:       httpx.Response[About]{},
		OptionalAuth: true,
	}, guards.Optional, handler.GetAbout)
	api.PUT("/about", apidoc.Operation{
		Summary:   "更新关于页面",
		Tag:       "关于",
		Output:    httpx.Response[About]{},
		Input:     AboutInput{},
		Protected: true,
	}, guards.Editor, handler.SaveAbout)
	api.GET("/site/appearance", apidoc.Operation{
		Summary: "获取站点外观",
		Tag:     "站点外观",
		Output:  httpx.Response[SiteAppearance]{},
	}, handler.GetAppearance)
	api.PUT("/site/appearance", apidoc.Operation{
		Summary:   "更新站点外观",
		Tag:       "站点外观",
		Input:     SiteAppearanceInput{},
		Output:    httpx.Response[SiteAppearance]{},
		Protected: true,
	}, guards.Admin, handler.SaveAppearance)
}
