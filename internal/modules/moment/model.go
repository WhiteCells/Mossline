package moment

import (
	"encoding/json"
	"time"

	"gorm.io/gorm"

	"mossline/internal/modules/user"
)

// MomentRecord 对应站点动态及可见范围
type MomentRecord struct {
	ID              uint64          `gorm:"column:id;primaryKey;autoIncrement;not null;comment:动态 ID"`
	UserID          uint64          `gorm:"column:user_id;not null;index:idx_moments_user_deleted,priority:1;comment:发布者 ID，关联 users.id"`
	Content         string          `gorm:"column:content;type:longtext;not null;comment:动态正文"`
	Status          string          `gorm:"column:status;type:enum('draft','published','scheduled','offline');not null;default:'draft';index:idx_moments_status_published,priority:1;comment:发布状态，draft 为草稿，published 为已发布，scheduled 为定时发布，offline 为已下线"`
	Visibility      string          `gorm:"column:visibility;type:enum('public','private','unlisted');not null;default:'public';index:idx_moments_visibility_published,priority:1;comment:可见范围，public 为公开，private 为私密，unlisted 为不公开列出"`
	AttachmentsJSON json.RawMessage `gorm:"column:attachments_json;type:json;comment:预留的附件数据，当前附件关联由 attachment_refs 维护"`
	PublishedAt     *time.Time      `gorm:"column:published_at;precision:6;index:idx_moments_status_published,priority:2;index:idx_moments_visibility_published,priority:2;comment:动态发布时间，定时发布时为计划发布时间"`
	CreatedAt       time.Time       `gorm:"column:created_at;precision:6;not null;default:CURRENT_TIMESTAMP(6);comment:创建时间"`
	UpdatedAt       time.Time       `gorm:"column:updated_at;precision:6;not null;default:CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6);comment:最后更新时间"`
	DeletedAt       gorm.DeletedAt  `gorm:"column:deleted_at;precision:6;index:idx_moments_user_deleted,priority:2;index:idx_moments_status_published,priority:3;index:idx_moments_visibility_published,priority:3;comment:软删除时间，空值表示未删除"`

	User *user.UserRecord `gorm:"foreignKey:UserID;references:ID;constraint:fk_moments_user,OnDelete:RESTRICT" json:"-"`
}

func (MomentRecord) TableName() string    { return "moments" }
func (MomentRecord) TableComment() string { return "站点动态及可见范围" }
