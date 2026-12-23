package user

import (
	"mossline/internal/modules/auth"
	"mossline/internal/platform/apidoc"
	"mossline/internal/platform/httpx"
)

// RegisterRoutes 注册用户管理接口，所有操作仅允许管理员访问
func RegisterRoutes(api *apidoc.Router, service *Service, guards auth.Guards) {
	handler := NewHandler(service)
	api.GET("/users", apidoc.Operation{
		Summary:   "分页查询用户",
		Tag:       "用户管理",
		Output:    httpx.Response[UserPage]{},
		Protected: true,
		Query:     ListQuery{},
	}, guards.Admin, handler.List)
	api.GET("/users/:id", apidoc.Operation{
		Summary:   "获取用户",
		Tag:       "用户管理",
		Output:    httpx.Response[User]{},
		Protected: true,
	}, guards.Admin, handler.Get)
	api.POST("/users", apidoc.Operation{
		Summary:   "创建用户",
		Tag:       "用户管理",
		Output:    httpx.Response[User]{},
		Input:     CreateRequest{},
		Protected: true,
		Created:   true,
	}, guards.Admin, handler.Create)
	api.PUT("/users/:id", apidoc.Operation{
		Summary:   "更新用户",
		Tag:       "用户管理",
		Output:    httpx.Response[User]{},
		Input:     UpdateRequest{},
		Protected: true,
	}, guards.Admin, handler.Update)
	api.PATCH("/users/:id/status", apidoc.Operation{
		Summary:   "修改用户状态",
		Tag:       "用户管理",
		Output:    httpx.Response[User]{},
		Input:     StatusRequest{},
		Protected: true,
	}, guards.Admin, handler.Status)
	api.DELETE("/users/:id", apidoc.Operation{
		Summary:     "删除单个或批量用户",
		Tag:         "用户管理",
		Output:      httpx.Response[map[string]any]{},
		Protected:   true,
		Description: "按 ID 删除时无需请求体；批量删除需提供 ids。",
	}, guards.Admin, handler.Delete)
	api.DELETE("/users", apidoc.Operation{
		Summary:     "删除单个或批量用户",
		Tag:         "用户管理",
		Output:      httpx.Response[map[string]any]{},
		Input:       httpx.BatchIDsRequest{},
		Protected:   true,
		Description: "按 ID 删除时无需请求体；批量删除需提供 ids。",
	}, guards.Admin, handler.Delete)
}
