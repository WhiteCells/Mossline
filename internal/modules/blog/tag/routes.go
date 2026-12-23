package tag

import (
	"mossline/internal/modules/auth"
	"mossline/internal/platform/apidoc"
	"mossline/internal/platform/httpx"
)

func RegisterRoutes(api *apidoc.Router, service *Service, guards auth.Guards) {
	handler := &Handler{service: service}
	api.GET("/tag", apidoc.Operation{
		Summary:      "分页查询标签",
		Tag:          "标签",
		Output:       httpx.Response[TagPage]{},
		OptionalAuth: true,
		Query:        ListQuery{},
		Description:  "匿名用户仅能查看公开内容，管理员和编辑登录后可查看非公开内容。",
	}, guards.Optional, handler.List)
	api.GET("/tag/:id", apidoc.Operation{
		Summary:      "获取标签",
		Tag:          "标签",
		Output:       httpx.Response[Tag]{},
		OptionalAuth: true,
	}, guards.Optional, handler.Get)
	api.POST("/tag", apidoc.Operation{
		Summary:   "创建或更新标签",
		Tag:       "标签",
		Output:    httpx.Response[Tag]{},
		Input:     TagInput{},
		Protected: true,
		Created:   true,
	}, guards.Editor, handler.Save)
	api.PUT("/tag/:id", apidoc.Operation{
		Summary:   "创建或更新标签",
		Tag:       "标签",
		Output:    httpx.Response[Tag]{},
		Input:     TagInput{},
		Protected: true,
	}, guards.Editor, handler.Save)
	api.PATCH("/tag/:id/status", apidoc.Operation{
		Summary:   "修改标签状态",
		Tag:       "标签",
		Output:    httpx.Response[Tag]{},
		Input:     ActivateRequest{},
		Protected: true,
	}, guards.Editor, handler.Status)
	api.DELETE("/tag/:id", apidoc.Operation{
		Summary:     "删除单个或批量标签",
		Tag:         "标签",
		Output:      httpx.Response[map[string]any]{},
		Protected:   true,
		Description: "按 ID 删除时无需请求体；批量删除需提供 ids。",
	}, guards.Editor, handler.Delete)
	api.DELETE("/tag", apidoc.Operation{
		Summary:     "删除单个或批量标签",
		Tag:         "标签",
		Output:      httpx.Response[map[string]any]{},
		Input:       httpx.ResourceIDsRequest{},
		Protected:   true,
		Description: "按 ID 删除时无需请求体；批量删除需提供 ids。",
	}, guards.Editor, handler.Delete)
}
