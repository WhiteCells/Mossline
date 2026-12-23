package httpx

import (
	"errors"
	"strconv"

	"github.com/gin-gonic/gin"

	"mossline/internal/platform/apperr"
	"mossline/internal/platform/input"
)

// ResourceIDsRequest 兼容使用数字或字符串表示 ID 的批量请求
type ResourceIDsRequest struct {
	IDs []any `json:"ids"`
}

// ResourceID 解析路径中的正整数 ID，失败时写入错误响应，调用方应立即返回
func ResourceID(c *gin.Context) (uint64, bool) {
	id, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil || id == 0 {
		Failure(c, 400, "INVALID_ID", "资源 ID 不正确", nil)
		return 0, false
	}
	return id, true
}

// OptionalResourceID 创建资源时省略路径 ID，更新时必须为正整数
func OptionalResourceID(c *gin.Context) (uint64, bool) {
	if c.Param("id") == "" {
		return 0, true
	}
	return ResourceID(c)
}

// ResourceIDs 优先读取路径 ID，批量删除时校验请求体并去重
func ResourceIDs(c *gin.Context) ([]uint64, bool) {
	if c.Param("id") != "" {
		id, ok := ResourceID(c)
		return []uint64{id}, ok
	}
	var req ResourceIDsRequest
	if !BindJSON(c, &req) {
		return nil, false
	}
	ids, err := input.IDs(req.IDs)
	if err != nil || len(ids) == 0 {
		ResourceError(c, apperr.ErrInvalid)
		return nil, false
	}
	return ids, true
}

// ResourceError 将资源操作的错误映射为 HTTP 响应，内部异常不直接暴露给客户端
func ResourceError(c *gin.Context, err error) {
	switch {
	case errors.Is(err, apperr.ErrInvalid):
		Failure(c, 422, "VALIDATION_FAILED", "请检查请求参数", map[string][]string{"body": {"字段格式、状态或关联资源不正确"}})
	case errors.Is(err, apperr.ErrNotFound):
		Failure(c, 404, "NOT_FOUND", "资源不存在", nil)
	case errors.Is(err, apperr.ErrConflict):
		Failure(c, 409, "CONFLICT", "名称或标识已存在", nil)
	case errors.Is(err, apperr.ErrReferenced):
		Failure(c, 409, "RESOURCE_REFERENCED", "资源仍被内容引用，不能删除", nil)
	default:
		Failure(c, 500, "INTERNAL_ERROR", "服务暂时无法完成请求", nil)
	}
}
