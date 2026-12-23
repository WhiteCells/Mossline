package friend

import "time"

type Friend struct {
	ID        uint64    `json:"id"`
	Name      string    `json:"name"`
	URI       string    `json:"uri" gorm:"column:url"`
	Logo      string    `json:"logo,omitempty" gorm:"column:logo_url"`
	Desc      string    `json:"desc,omitempty" gorm:"column:description"`
	Group     string    `json:"group,omitempty" gorm:"column:group_name"`
	Sort      int       `json:"sort" gorm:"column:sort_order"`
	Activate  bool      `json:"activate" gorm:"column:is_active"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}
