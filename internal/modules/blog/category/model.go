package category

import (
	"time"

	"gorm.io/gorm"
)

// CategoryRecord 对应文章分类及父子层级
type CategoryRecord struct {
	ID          uint64         `gorm:"column:id;primaryKey;autoIncrement;not null;comment:分类 ID"`
	ParentID    *uint64        `gorm:"column:parent_id;index:idx_categories_parent_sort,priority:1;comment:父分类 ID，关联 categories.id，空值表示顶级分类"`
	Name        string         `gorm:"column:name;size:100;not null;uniqueIndex:uq_categories_name;comment:分类名称"`
	Slug        string         `gorm:"column:slug;size:120;not null;uniqueIndex:uq_categories_slug;comment:分类的 URL 标识"`
	Description *string        `gorm:"column:description;size:500;comment:分类说明"`
	SortOrder   int            `gorm:"column:sort_order;size:32;not null;default:0;index:idx_categories_parent_sort,priority:2;index:idx_categories_status_sort_deleted,priority:2;comment:分类排序值"`
	Status      string         `gorm:"column:status;type:enum('active','disabled');not null;default:'active';index:idx_categories_status_sort_deleted,priority:1;comment:启用状态，active 为启用，disabled 为停用"`
	CreatedAt   time.Time      `gorm:"column:created_at;precision:6;not null;default:CURRENT_TIMESTAMP(6);comment:创建时间"`
	UpdatedAt   time.Time      `gorm:"column:updated_at;precision:6;not null;default:CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6);comment:最后更新时间"`
	DeletedAt   gorm.DeletedAt `gorm:"column:deleted_at;precision:6;index:idx_categories_status_sort_deleted,priority:3;comment:软删除时间，空值表示未删除"`

	Parent *CategoryRecord `gorm:"foreignKey:ParentID;references:ID;constraint:fk_categories_parent,OnDelete:SET NULL" json:"-"`
}

func (CategoryRecord) TableName() string    { return "categories" }
func (CategoryRecord) TableComment() string { return "文章分类及父子层级" }
