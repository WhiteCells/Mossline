package moment

import (
	"time"

	"mossline/internal/modules/attachment"
)

type Moment struct {
	ID          uint64                      `json:"id"`
	Content     string                      `json:"content"`
	Status      string                      `json:"status"`
	Visibility  string                      `json:"visibility"`
	Attachments []attachment.AttachmentView `json:"attachments" gorm:"-"`
	PublishedAt *time.Time                  `json:"published_at"`
	CreatedAt   time.Time                   `json:"created_at"`
	UpdatedAt   time.Time                   `json:"updated_at"`
}
