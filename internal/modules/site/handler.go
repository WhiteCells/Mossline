package site

import (
	"github.com/gin-gonic/gin"

	"mossline/internal/modules/auth"
	"mossline/internal/platform/httpx"
)

type Handler struct{ service *Service }

func NewHandler(service *Service) *Handler { return &Handler{service: service} }

func (h *Handler) GetAbout(c *gin.Context) {
	item, err := h.service.GetAbout(c.Request.Context(), auth.CanReadUnpublished(c))
	if err != nil {
		httpx.ResourceError(c, err)
		return
	}
	httpx.Success(c, item)
}

func (h *Handler) SaveAbout(c *gin.Context) {
	var input AboutInput
	if !httpx.BindJSON(c, &input) {
		return
	}
	user, _ := auth.CurrentUser(c)
	item, err := h.service.SaveAbout(c.Request.Context(), user.ID, input)
	if err != nil {
		httpx.ResourceError(c, err)
		return
	}
	httpx.Success(c, item)
}

func (h *Handler) GetAppearance(c *gin.Context) {
	item, err := h.service.GetAppearance(c.Request.Context())
	if err != nil {
		httpx.ResourceError(c, err)
		return
	}
	httpx.Success(c, item)
}

func (h *Handler) SaveAppearance(c *gin.Context) {
	var input SiteAppearanceInput
	if !httpx.BindJSON(c, &input) {
		return
	}
	item, err := h.service.SaveAppearance(c.Request.Context(), input)
	if err != nil {
		httpx.ResourceError(c, err)
		return
	}
	httpx.Success(c, item)
}
