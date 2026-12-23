package category

import "mossline/internal/platform/httpx"

type ListQuery struct {
	httpx.ListParams
	Status string `query:"status"`
	Admin  bool   `json:"-"`
}

type CategoryInput struct {
	Name        *string `json:"name" required:"false"`
	Slug        *string `json:"slug" required:"false"`
	Description *string `json:"description" required:"false"`
	ParentID    any     `json:"parent_id" required:"false"`
	Sort        *int    `json:"sort" required:"false"`
	Activate    *bool   `json:"activate" required:"false"`
}

type ActivateRequest struct {
	Activate bool `json:"activate"`
}

type CategoryPage struct {
	Items      []Category       `json:"items"`
	Pagination httpx.Pagination `json:"pagination"`
}
