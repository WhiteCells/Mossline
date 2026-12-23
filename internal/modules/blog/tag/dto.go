package tag

import "mossline/internal/platform/httpx"

type ListQuery struct {
	httpx.ListParams
	Status string `query:"status"`
	Admin  bool   `json:"-"`
}

type TagInput struct {
	Name        *string `json:"name" required:"false"`
	Slug        *string `json:"slug" required:"false"`
	Description *string `json:"description" required:"false"`
	Activate    *bool   `json:"activate" required:"false"`
}

type ActivateRequest struct {
	Activate bool `json:"activate"`
}

type TagPage struct {
	Items      []Tag            `json:"items"`
	Pagination httpx.Pagination `json:"pagination"`
}
