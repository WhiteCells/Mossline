package post

import (
	"mossline/internal/modules/auth"
	"mossline/internal/platform/apidoc"
	"mossline/internal/platform/httpx"
)

func RegisterRoutes(api *apidoc.Router, service *Service, guards auth.Guards) {
	handler := &Handler{service: service}
	api.GET("/post", apidoc.Operation{
		Summary:      "分页查询文章",
		Tag:          "文章",
		Output:       httpx.Response[PostPage]{},
		OptionalAuth: true,
		Query:        ListQuery{},
		Description:  "匿名用户仅能查看公开内容，管理员和编辑登录后可查看非公开内容。",
	}, guards.Optional, handler.List)
	api.GET("/post/:identifier", apidoc.Operation{
		Summary:      "获取文章",
		Tag:          "文章",
		Output:       httpx.Response[Post]{},
		OptionalAuth: true,
	}, guards.Optional, handler.Get)
	api.POST("/post", apidoc.Operation{
		Summary:   "创建或更新文章",
		Tag:       "文章",
		Output:    httpx.Response[Post]{},
		Input:     PostInput{},
		Protected: true,
		Created:   true,
	}, guards.Editor, handler.Save)
	api.PUT("/post/:id", apidoc.Operation{
		Summary:   "创建或更新文章",
		Tag:       "文章",
		Output:    httpx.Response[Post]{},
		Input:     PostInput{},
		Protected: true,
	}, guards.Editor, handler.Save)
	api.PATCH("/post/:id", apidoc.Operation{
		Summary:   "创建或更新文章",
		Tag:       "文章",
		Output:    httpx.Response[Post]{},
		Input:     PostInput{},
		Protected: true,
	}, guards.Editor, handler.Save)
	api.PATCH("/post/status", apidoc.Operation{
		Summary:   "批量修改文章状态",
		Tag:       "文章",
		Output:    httpx.Response[map[string]any]{},
		Input:     PostStatusRequest{},
		Protected: true,
	}, guards.Editor, handler.Status)
	api.DELETE("/post/:id", apidoc.Operation{
		Summary:     "删除单个或批量文章",
		Tag:         "文章",
		Output:      httpx.Response[map[string]any]{},
		Protected:   true,
		Description: "按 ID 删除时无需请求体；批量删除需提供 ids。",
	}, guards.Editor, handler.Delete)
	api.DELETE("/post", apidoc.Operation{
		Summary:     "删除单个或批量文章",
		Tag:         "文章",
		Output:      httpx.Response[map[string]any]{},
		Input:       httpx.ResourceIDsRequest{},
		Protected:   true,
		Description: "按 ID 删除时无需请求体；批量删除需提供 ids。",
	}, guards.Editor, handler.Delete)
}
