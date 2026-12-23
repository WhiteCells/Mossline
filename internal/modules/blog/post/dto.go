package post

import "mossline/internal/platform/httpx"

type ListQuery struct {
	httpx.ListParams
	Status   string `query:"status"`
	Category string `query:"category"`
	Tag      string `query:"tag"`
	DateFrom string `query:"date_from" format:"date"`
	DateTo   string `query:"date_to" format:"date"`
	Admin    bool   `json:"-"`
}

type PostInput struct {
	Title                 *string `json:"title" required:"false"`
	Slug                  *string `json:"slug" required:"false"`
	Desc                  *string `json:"desc" required:"false"`
	Cover                 *string `json:"cover" required:"false"`
	CategoryID            any     `json:"category_id" required:"false"`
	TagIDs                []any   `json:"tag_ids" required:"false"`
	Content               *string `json:"content" required:"false"`
	ContentType           *string `json:"content_type" required:"false"`
	Status                *string `json:"status" required:"false"`
	IsTop                 *bool   `json:"is_top" required:"false"`
	PublishedAt           *string `json:"published_at" required:"false"`
	SEOTitle              *string `json:"seo_title" required:"false"`
	SEODescription        *string `json:"seo_description" required:"false"`
	AttachmentRelationKey string  `json:"attachment_relation_key" required:"false"`
}

type PostStatusRequest struct {
	IDs    []any  `json:"ids"`
	Status string `json:"status"`
}

type PostPage struct {
	Items      []Post           `json:"items"`
	Pagination httpx.Pagination `json:"pagination"`
}
