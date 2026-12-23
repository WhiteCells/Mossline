package friend

import "mossline/internal/platform/httpx"

type ListQuery struct {
	httpx.ListParams
	Status string `query:"status"`
	Admin  bool   `json:"-"`
}

type FriendInput struct {
	Name     *string `json:"name" required:"false"`
	URI      *string `json:"uri" required:"false"`
	Logo     *string `json:"logo" required:"false"`
	Desc     *string `json:"desc" required:"false"`
	Group    *string `json:"group" required:"false"`
	Sort     *int    `json:"sort" required:"false"`
	Activate *bool   `json:"activate" required:"false"`
}

type ActivateRequest struct {
	Activate bool `json:"activate"`
}

type FriendPage struct {
	Items      []Friend         `json:"items"`
	Pagination httpx.Pagination `json:"pagination"`
}
