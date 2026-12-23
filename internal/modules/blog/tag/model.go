package tag

import (
	"time"

	"gorm.io/gorm"

	"mossline/internal/modules/blog"
)

// TagRecord 对应文章标签
type TagRecord struct {
	ID          uint64         `gorm:"column:id;primaryKey;autoIncrement;not null;comment:标签 ID"`
	Name        string         `gorm:"column:name;size:100;not null;uniqueIndex:uq_tags_name;comment:标签名称"`
	Slug        string         `gorm:"column:slug;size:120;not null;uniqueIndex:uq_tags_slug;comment:标签的 URL 标识"`
	Description *string        `gorm:"column:description;size:500;comment:标签说明"`
	Status      string         `gorm:"column:status;type:enum('active','disabled');not null;default:'active';index:idx_tags_status_deleted,priority:1;comment:启用状态，active 为启用，disabled 为停用"`
	CreatedAt   time.Time      `gorm:"column:created_at;precision:6;not null;default:CURRENT_TIMESTAMP(6);index:idx_tags_created_at;comment:创建时间"`
	UpdatedAt   time.Time      `gorm:"column:updated_at;precision:6;not null;default:CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6);comment:最后更新时间"`
	DeletedAt   gorm.DeletedAt `gorm:"column:deleted_at;precision:6;index:idx_tags_status_deleted,priority:2;comment:软删除时间，空值表示未删除"`

	PostLinks []blog.PostTagRecord `gorm:"foreignKey:TagID;references:ID;constraint:fk_post_tags_tag,OnDelete:CASCADE" json:"-"`
}

func (TagRecord) TableName() string    { return "tags" }
func (TagRecord) TableComment() string { return "文章标签" }
