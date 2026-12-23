package moment

import (
	"mossline/internal/modules/auth"
	"mossline/internal/platform/apidoc"
	"mossline/internal/platform/httpx"
)

func RegisterRoutes(api *apidoc.Router, service *Service, guards auth.Guards) {
	handler := &Handler{service: service}
	api.GET("/moment", apidoc.Operation{
		Summary:      "分页查询动态",
		Tag:          "动态",
		Output:       httpx.Response[MomentPage]{},
		OptionalAuth: true,
		Query:        ListQuery{},
		Description:  "匿名用户仅能查看公开内容，管理员和编辑登录后可查看非公开内容。",
	}, guards.Optional, handler.List)
	api.GET("/moment/:id", apidoc.Operation{
		Summary:      "获取动态",
		Tag:          "动态",
		Output:       httpx.Response[Moment]{},
		OptionalAuth: true,
	}, guards.Optional, handler.Get)
	api.POST("/moment", apidoc.Operation{
		Summary:   "创建或更新动态",
		Tag:       "动态",
		Output:    httpx.Response[Moment]{},
		Input:     MomentInput{},
		Protected: true,
		Created:   true,
	}, guards.Editor, handler.Save)
	api.PUT("/moment/:id", apidoc.Operation{
		Summary:   "创建或更新动态",
		Tag:       "动态",
		Output:    httpx.Response[Moment]{},
		Input:     MomentInput{},
		Protected: true,
	}, guards.Editor, handler.Save)
	api.PATCH("/moment/:id/status", apidoc.Operation{
		Summary:   "修改动态状态",
		Tag:       "动态",
		Output:    httpx.Response[Moment]{},
		Input:     StatusRequest{},
		Protected: true,
	}, guards.Editor, handler.Status)
	api.DELETE("/moment/:id", apidoc.Operation{
		Summary:     "删除单个或批量动态",
		Tag:         "动态",
		Output:      httpx.Response[map[string]any]{},
		Protected:   true,
		Description: "按 ID 删除时无需请求体；批量删除需提供 ids。",
	}, guards.Editor, handler.Delete)
	api.DELETE("/moment", apidoc.Operation{
		Summary:     "删除单个或批量动态",
		Tag:         "动态",
		Output:      httpx.Response[map[string]any]{},
		Input:       httpx.ResourceIDsRequest{},
		Protected:   true,
		Description: "按 ID 删除时无需请求体；批量删除需提供 ids。",
	}, guards.Editor, handler.Delete)
}
