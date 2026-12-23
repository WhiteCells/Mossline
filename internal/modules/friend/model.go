package friend

import (
	"time"

	"gorm.io/gorm"
)

// FriendRecord 对应站点友情链接
type FriendRecord struct {
	ID          uint64         `gorm:"column:id;primaryKey;autoIncrement;not null;comment:友链 ID"`
	Name        string         `gorm:"column:name;size:100;not null;comment:站点名称"`
	URL         string         `gorm:"column:url;size:500;not null;uniqueIndex:uq_friends_url;comment:站点链接地址"`
	LogoURL     *string        `gorm:"column:logo_url;size:500;comment:站点图标地址"`
	Description *string        `gorm:"column:description;size:500;comment:站点简介"`
	GroupName   *string        `gorm:"column:group_name;size:100;index:idx_friends_group_sort,priority:1;comment:友链分组名称"`
	SortOrder   int            `gorm:"column:sort_order;size:32;not null;default:0;index:idx_friends_active_sort_deleted,priority:2;index:idx_friends_group_sort,priority:2;comment:友链排序值"`
	IsActive    *bool          `gorm:"column:is_active;not null;default:true;index:idx_friends_active_sort_deleted,priority:1;comment:是否在公开站点展示"`
	CreatedAt   time.Time      `gorm:"column:created_at;precision:6;not null;default:CURRENT_TIMESTAMP(6);comment:创建时间"`
	UpdatedAt   time.Time      `gorm:"column:updated_at;precision:6;not null;default:CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6);comment:最后更新时间"`
	DeletedAt   gorm.DeletedAt `gorm:"column:deleted_at;precision:6;index:idx_friends_active_sort_deleted,priority:3;comment:软删除时间，空值表示未删除"`
}

func (FriendRecord) TableName() string    { return "friends" }
func (FriendRecord) TableComment() string { return "站点友情链接" }
