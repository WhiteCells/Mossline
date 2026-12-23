package post

import (
	"strings"

	"github.com/gin-gonic/gin"

	"mossline/internal/modules/auth"
	"mossline/internal/platform/httpx"
	"mossline/internal/platform/input"
)

type Handler struct{ service *Service }

func (h *Handler) List(c *gin.Context) {
	opt := ListQuery{
		ListParams: httpx.ParseListParams(c),
		Status:     strings.TrimSpace(c.Query("status")),
		Admin:      auth.CanReadUnpublished(c),
		Category:   strings.TrimSpace(c.Query("category")),
		Tag:        strings.TrimSpace(c.Query("tag")),
		DateFrom:   c.Query("date_from"),
		DateTo:     c.Query("date_to"),
	}
	items, total, err := h.service.List(c.Request.Context(), opt)
	if err != nil {
		httpx.ResourceError(c, err)
		return
	}
	httpx.Success(c, PostPage{Items: items, Pagination: httpx.NewPagination(opt.Page, opt.Size, total)})
}

func (h *Handler) Get(c *gin.Context) {
	item, err := h.service.Get(c.Request.Context(), c.Param("identifier"), auth.CanReadUnpublished(c))
	if err != nil {
		httpx.ResourceError(c, err)
		return
	}
	httpx.Success(c, item)
}

func (h *Handler) Save(c *gin.Context) {
	var req PostInput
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
	var req PostStatusRequest
	if !httpx.BindJSON(c, &req) {
		return
	}
	ids, err := input.IDs(req.IDs)
	if err != nil {
		httpx.ResourceError(c, err)
		return
	}
	if err = h.service.SetStatus(c.Request.Context(), ids, req.Status); err != nil {
		httpx.ResourceError(c, err)
		return
	}
	httpx.Success(c, gin.H{})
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
