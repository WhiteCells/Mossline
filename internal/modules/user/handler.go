package user

import (
	"errors"
	"strconv"

	"github.com/gin-gonic/gin"

	"mossline/internal/modules/auth"
	"mossline/internal/platform/apperr"
	"mossline/internal/platform/httpx"
)

type Handler struct{ service *Service }

func NewHandler(service *Service) *Handler { return &Handler{service: service} }

func idParam(c *gin.Context) (uint64, bool) {
	id, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil || id == 0 {
		httpx.Failure(c, 400, "INVALID_ID", "用户 ID 不正确", nil)
		return 0, false
	}
	return id, true
}

func fail(c *gin.Context, err error) {
	var fields validationErrors
	switch {
	case errors.As(err, &fields):
		httpx.Failure(c, 422, "VALIDATION_FAILED", "请检查用户信息", fields)
	case errors.Is(err, ErrInvalidStatus):
		httpx.Failure(c, 422, "VALIDATION_FAILED", "用户状态不正确", nil)
	case errors.Is(err, ErrEmptySelection):
		httpx.Failure(c, 422, "VALIDATION_FAILED", "请选择用户", nil)
	case errors.Is(err, apperr.ErrNotFound):
		httpx.Failure(c, 404, "NOT_FOUND", "用户不存在", nil)
	case errors.Is(err, ErrDisableSelf):
		httpx.Failure(c, 409, "PROTECTED_USER", "不能禁用当前登录用户", nil)
	case errors.Is(err, ErrProtected):
		httpx.Failure(c, 409, "PROTECTED_USER", "不能删除当前用户或最后一个管理员", nil)
	case errors.Is(err, apperr.ErrConflict):
		httpx.Failure(c, 409, "CONFLICT", "用户名或邮箱已存在", nil)
	default:
		httpx.Failure(c, 500, "INTERNAL_ERROR", "用户操作失败", nil)
	}
}

func (h *Handler) List(c *gin.Context) {
	query := ListQuery{
		ListParams: httpx.ParseListParams(c),
		Role:       c.Query("role"),
		Status:     c.Query("status"),
	}
	items, total, err := h.service.List(c.Request.Context(), query)
	if err != nil {
		fail(c, err)
		return
	}
	httpx.Success(c, UserPage{Items: items, Pagination: httpx.NewPagination(query.Page, query.Size, total)})
}

func (h *Handler) Get(c *gin.Context) {
	id, ok := idParam(c)
	if !ok {
		return
	}
	item, err := h.service.Get(c.Request.Context(), id)
	if err != nil {
		fail(c, err)
		return
	}
	httpx.Success(c, item)
}

func (h *Handler) Create(c *gin.Context) {
	var input CreateRequest
	if !httpx.BindJSON(c, &input) {
		return
	}
	item, err := h.service.Create(c.Request.Context(), input)
	if err != nil {
		fail(c, err)
		return
	}
	httpx.Created(c, item)
}

func (h *Handler) Update(c *gin.Context) {
	id, ok := idParam(c)
	if !ok {
		return
	}
	var input UpdateRequest
	if !httpx.BindJSON(c, &input) {
		return
	}
	actor, _ := auth.CurrentUser(c)
	item, err := h.service.Update(c.Request.Context(), actor.ID, id, input)
	if err != nil {
		fail(c, err)
		return
	}
	httpx.Success(c, item)
}

func (h *Handler) Status(c *gin.Context) {
	id, ok := idParam(c)
	if !ok {
		return
	}
	var input StatusRequest
	if !httpx.BindJSON(c, &input) {
		return
	}
	actor, _ := auth.CurrentUser(c)
	item, err := h.service.SetStatus(c.Request.Context(), actor.ID, id, input.Status)
	if err != nil {
		fail(c, err)
		return
	}
	httpx.Success(c, item)
}

func (h *Handler) Delete(c *gin.Context) {
	var ids []uint64
	if c.Param("id") != "" {
		id, ok := idParam(c)
		if !ok {
			return
		}
		ids = []uint64{id}
	} else {
		var body httpx.BatchIDsRequest
		if !httpx.BindJSON(c, &body) {
			return
		}
		ids = body.IDs
	}
	actor, _ := auth.CurrentUser(c)
	if err := h.service.Delete(c.Request.Context(), actor.ID, ids); err != nil {
		fail(c, err)
		return
	}
	httpx.Success(c, gin.H{})
}
