package attachment

import (
	"mossline/internal/modules/auth"
	"mossline/internal/platform/apidoc"
	"mossline/internal/platform/httpx"
)

// RegisterRoutes 注册仅管理员和编辑者可用的附件库与上传接口
func RegisterRoutes(api *apidoc.Router, service *Service, guards auth.Guards) {
	handler := NewHandler(service)
	api.GET("/attachment", apidoc.Operation{
		Summary:   "分页查询附件",
		Tag:       "附件",
		Output:    httpx.Response[AttachmentPage]{},
		Protected: true,
		Query:     ListQuery{},
	}, guards.Editor, handler.List)
	api.GET("/attachment/:id", apidoc.Operation{
		Summary:   "获取附件",
		Tag:       "附件",
		Output:    httpx.Response[Attachment]{},
		Protected: true,
	}, guards.Editor, handler.Get)
	api.POST("/attachment", apidoc.Operation{
		Summary:   "上传附件",
		Tag:       "附件",
		Output:    httpx.Response[Attachment]{},
		Protected: true,
		Input:     UploadRequest{},
		Created:   true,
	}, guards.Editor, handler.Upload)
	api.PATCH("/attachment/:id", apidoc.Operation{
		Summary:   "重命名附件",
		Tag:       "附件",
		Output:    httpx.Response[Attachment]{},
		Input:     RenameRequest{},
		Protected: true,
	}, guards.Editor, handler.Rename)
	api.DELETE("/attachment/:id", apidoc.Operation{
		Summary:   "删除附件",
		Tag:       "附件",
		Output:    httpx.Response[map[string]any]{},
		Protected: true,
	}, guards.Editor, handler.Delete)
	api.DELETE("/attachment", apidoc.Operation{
		Summary:   "批量删除附件",
		Tag:       "附件",
		Output:    httpx.Response[map[string]any]{},
		Input:     httpx.BatchIDsRequest{},
		Protected: true,
	}, guards.Editor, handler.DeleteBatch)
}
