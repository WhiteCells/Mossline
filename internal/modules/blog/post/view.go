package post

import (
	"time"

	"mossline/internal/modules/blog/category"
	"mossline/internal/modules/blog/tag"
)

type UserSummary struct {
	ID       uint64 `json:"id"`
	Username string `json:"username"`
	Nickname string `json:"nickname"`
}

type Post struct {
	ID             uint64             `json:"id"`
	Title          string             `json:"title"`
	Slug           string             `json:"slug"`
	Desc           string             `json:"desc"`
	Cover          string             `json:"cover,omitempty"`
	Content        string             `json:"content,omitempty"`
	ContentType    string             `json:"content_type,omitempty"`
	Status         string             `json:"status"`
	IsTop          bool               `json:"is_top"`
	ViewCount      uint64             `json:"view_count"`
	CommentsCount  uint64             `json:"comments_count"`
	Author         UserSummary        `json:"author"`
	Category       *category.Category `json:"category"`
	Tags           []tag.Tag          `json:"tags"`
	SEOTitle       string             `json:"seo_title,omitempty"`
	SEODescription string             `json:"seo_description,omitempty"`
	PublishedAt    *time.Time         `json:"published_at"`
	CreatedAt      time.Time          `json:"created_at"`
	UpdatedAt      time.Time          `json:"updated_at"`
}
