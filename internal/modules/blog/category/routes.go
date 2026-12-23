package category

import (
	"mossline/internal/modules/auth"
	"mossline/internal/platform/apidoc"
	"mossline/internal/platform/httpx"
)

func RegisterRoutes(api *apidoc.Router, service *Service, guards auth.Guards) {
	handler := &Handler{service: service}
	api.GET("/category", apidoc.Operation{
		Summary:      "分页查询分类",
		Tag:          "分类",
		Output:       httpx.Response[CategoryPage]{},
		OptionalAuth: true,
		Query:        ListQuery{},
		Description:  "匿名用户仅能查看公开内容，管理员和编辑登录后可查看非公开内容。",
	}, guards.Optional, handler.List)
	api.GET("/category/:id", apidoc.Operation{
		Summary:      "获取分类",
		Tag:          "分类",
		Output:       httpx.Response[Category]{},
		OptionalAuth: true,
	}, guards.Optional, handler.Get)
	api.POST("/category", apidoc.Operation{
		Summary:   "创建或更新分类",
		Tag:       "分类",
		Output:    httpx.Response[Category]{},
		Input:     CategoryInput{},
		Protected: true,
		Created:   true,
	}, guards.Editor, handler.Save)
	api.PUT("/category/:id", apidoc.Operation{
		Summary:   "创建或更新分类",
		Tag:       "分类",
		Output:    httpx.Response[Category]{},
		Input:     CategoryInput{},
		Protected: true,
	}, guards.Editor, handler.Save)
	api.PATCH("/category/:id/status", apidoc.Operation{
		Summary:   "修改分类状态",
		Tag:       "分类",
		Output:    httpx.Response[Category]{},
		Input:     ActivateRequest{},
		Protected: true,
	}, guards.Editor, handler.Status)
	api.DELETE("/category/:id", apidoc.Operation{
		Summary:     "删除单个或批量分类",
		Tag:         "分类",
		Output:      httpx.Response[map[string]any]{},
		Protected:   true,
		Description: "按 ID 删除时无需请求体；批量删除需提供 ids。",
	}, guards.Editor, handler.Delete)
	api.DELETE("/category", apidoc.Operation{
		Summary:     "删除单个或批量分类",
		Tag:         "分类",
		Output:      httpx.Response[map[string]any]{},
		Input:       httpx.ResourceIDsRequest{},
		Protected:   true,
		Description: "按 ID 删除时无需请求体；批量删除需提供 ids。",
	}, guards.Editor, handler.Delete)
}
