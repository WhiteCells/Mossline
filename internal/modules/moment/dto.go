package moment

import "mossline/internal/platform/httpx"

type ListQuery struct {
	httpx.ListParams
	Status string `query:"status"`
	Admin  bool   `json:"-"`
}

type MomentInput struct {
	Content               *string `json:"content" required:"false"`
	Status                *string `json:"status" required:"false"`
	Visibility            *string `json:"visibility" required:"false"`
	PublishedAt           *string `json:"published_at" required:"false"`
	AttachmentRelationKey string  `json:"attachment_relation_key" required:"false"`
}

type StatusRequest struct {
	Status string `json:"status"`
}

type MomentPage struct {
	Items      []Moment         `json:"items"`
	Pagination httpx.Pagination `json:"pagination"`
}
