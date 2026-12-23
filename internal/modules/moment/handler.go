package moment

import (
	"strings"

	"github.com/gin-gonic/gin"

	"mossline/internal/modules/auth"
	"mossline/internal/platform/httpx"
)

type Handler struct{ service *Service }

func (h *Handler) List(c *gin.Context) {
	opt := ListQuery{
		ListParams: httpx.ParseListParams(c),
		Status:     strings.TrimSpace(c.Query("status")),
		Admin:      auth.CanReadUnpublished(c),
	}
	items, total, err := h.service.List(c.Request.Context(), opt)
	if err != nil {
		httpx.ResourceError(c, err)
		return
	}
	httpx.Success(c, MomentPage{Items: items, Pagination: httpx.NewPagination(opt.Page, opt.Size, total)})
}

func (h *Handler) Get(c *gin.Context) {
	id, ok := httpx.ResourceID(c)
	if !ok {
		return
	}
	item, err := h.service.Get(c.Request.Context(), id, auth.CanReadUnpublished(c))
	if err != nil {
		httpx.ResourceError(c, err)
		return
	}
	httpx.Success(c, item)
}

func (h *Handler) Save(c *gin.Context) {
	var req MomentInput
	if !httpx.BindJSON(c, &req) {
		return
	}
	id, ok := httpx.OptionalResourceID(c)
	if !ok {
		return
	}
	user, _ := auth.CurrentUser(c)
	item, err := h.service.Save(c.Request.Context(), id, user.ID, req)
	if err != nil {
		httpx.ResourceError(c, err)
		return
	}
	if id == 0 {
		httpx.Created(c, item)
	} else {
		httpx.Success(c, item)
	}
}

func (h *Handler) Status(c *gin.Context) {
	id, ok := httpx.ResourceID(c)
	if !ok {
		return
	}
	var req StatusRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	if err := h.service.SetStatus(c.Request.Context(), []uint64{id}, req.Status); err != nil {
		httpx.ResourceError(c, err)
		return
	}
	item, err := h.service.Get(c.Request.Context(), id, true)
	if err != nil {
		httpx.ResourceError(c, err)
		return
	}
	httpx.Success(c, item)
}

func (h *Handler) Delete(c *gin.Context) {
	ids, ok := httpx.ResourceIDs(c)
	if !ok {
		return
	}
	if err := h.service.Delete(c.Request.Context(), ids); err != nil {
		httpx.ResourceError(c, err)
		return
	}
	httpx.Success(c, gin.H{})
}
