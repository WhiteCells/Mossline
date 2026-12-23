package friend

import (
	"context"
	"net/url"
	"strings"

	"gorm.io/gorm"

	"mossline/internal/platform/apperr"
)

type Service struct{ db *gorm.DB }

func NewService(db *gorm.DB) *Service { return &Service{db: db} }

func validHTTPURL(value string) bool {
	parsed, err := url.ParseRequestURI(strings.TrimSpace(value))
	return err == nil && (parsed.Scheme == "http" || parsed.Scheme == "https") && parsed.Host != ""
}

// Save 创建或更新友链，站点和非空图标地址必须为完整 HTTP 或 HTTPS URL
func (s *Service) Save(ctx context.Context, id uint64, req FriendInput) (Friend, error) {
	if req.Name == nil || strings.TrimSpace(*req.Name) == "" || req.URI == nil || !validHTTPURL(*req.URI) {
		return Friend{}, apperr.ErrInvalid
	}
	item := Friend{ID: id, Name: strings.TrimSpace(*req.Name), URI: strings.TrimSpace(*req.URI), Activate: req.Activate == nil || *req.Activate}
	if req.Logo != nil {
		if *req.Logo != "" && !validHTTPURL(*req.Logo) {
			return Friend{}, apperr.ErrInvalid
		}
		item.Logo = *req.Logo
	}
	if req.Desc != nil {
		item.Desc = *req.Desc
	}
	if req.Group != nil {
		item.Group = *req.Group
	}
	if req.Sort != nil {
		item.Sort = *req.Sort
	}
	savedID, err := s.store(ctx, item)
	if err != nil {
		return Friend{}, err
	}
	return s.Get(ctx, savedID, true)
}
