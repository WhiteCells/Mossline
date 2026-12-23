package friend

import (
	"mossline/internal/modules/auth"
	"mossline/internal/platform/apidoc"
	"mossline/internal/platform/httpx"
)

func RegisterRoutes(api *apidoc.Router, service *Service, guards auth.Guards) {
	handler := &Handler{service: service}
	api.GET("/friend", apidoc.Operation{
		Summary:      "分页查询友链",
		Tag:          "友链",
		Output:       httpx.Response[FriendPage]{},
		OptionalAuth: true,
		Query:        ListQuery{},
		Description:  "匿名用户仅能查看公开内容，管理员和编辑登录后可查看非公开内容。",
	}, guards.Optional, handler.List)
	api.GET("/friend/:id", apidoc.Operation{
		Summary:      "获取友链",
		Tag:          "友链",
		Output:       httpx.Response[Friend]{},
		OptionalAuth: true,
	}, guards.Optional, handler.Get)
	api.POST("/friend", apidoc.Operation{
		Summary:   "创建或更新友链",
		Tag:       "友链",
		Output:    httpx.Response[Friend]{},
		Input:     FriendInput{},
		Protected: true,
		Created:   true,
	}, guards.Editor, handler.Save)
	api.PUT("/friend/:id", apidoc.Operation{
		Summary:   "创建或更新友链",
		Tag:       "友链",
		Output:    httpx.Response[Friend]{},
		Input:     FriendInput{},
		Protected: true,
	}, guards.Editor, handler.Save)
	api.PATCH("/friend/:id/status", apidoc.Operation{
		Summary:   "修改友链状态",
		Tag:       "友链",
		Output:    httpx.Response[Friend]{},
		Input:     ActivateRequest{},
		Protected: true,
	}, guards.Editor, handler.Status)
	api.DELETE("/friend/:id", apidoc.Operation{
		Summary:     "删除单个或批量友链",
		Tag:         "友链",
		Output:      httpx.Response[map[string]any]{},
		Protected:   true,
		Description: "按 ID 删除时无需请求体；批量删除需提供 ids。",
	}, guards.Editor, handler.Delete)
	api.DELETE("/friend", apidoc.Operation{
		Summary:     "删除单个或批量友链",
		Tag:         "友链",
		Output:      httpx.Response[map[string]any]{},
		Input:       httpx.ResourceIDsRequest{},
		Protected:   true,
		Description: "按 ID 删除时无需请求体；批量删除需提供 ids。",
	}, guards.Editor, handler.Delete)
}
