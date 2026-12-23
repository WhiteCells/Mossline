package site

import (
	"time"

	"mossline/internal/modules/user"
)

// AboutRecord 对应站点关于页，固定一条记录
type AboutRecord struct {
	ID          uint8      `gorm:"column:id;primaryKey;autoIncrement:false;not null;default:1;check:chk_about_singleton,id = 1;comment:关于页 ID，固定为 1"`
	Content     string     `gorm:"column:content;type:longtext;not null;comment:关于页正文"`
	ContentType string     `gorm:"column:content_type;type:enum('markdown','html');not null;default:'markdown';comment:正文格式，支持 Markdown 和 HTML"`
	Status      string     `gorm:"column:status;type:enum('draft','published');not null;default:'draft';comment:发布状态，draft 为草稿，published 为已发布"`
	PublishedAt *time.Time `gorm:"column:published_at;precision:6;comment:首次发布时间，空值表示从未发布"`
	UpdatedBy   *uint64    `gorm:"column:updated_by;comment:最后更新者 ID，关联 users.id"`
	CreatedAt   time.Time  `gorm:"column:created_at;precision:6;not null;default:CURRENT_TIMESTAMP(6);comment:创建时间"`
	UpdatedAt   time.Time  `gorm:"column:updated_at;precision:6;not null;default:CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6);comment:最后更新时间"`

	Editor *user.UserRecord `gorm:"foreignKey:UpdatedBy;references:ID;constraint:fk_about_updated_by,OnDelete:SET NULL" json:"-"`
}

func (AboutRecord) TableName() string    { return "about" }
func (AboutRecord) TableComment() string { return "站点关于页，固定一条记录" }

// SiteAppearanceRecord 对应站点外观与首页文案，固定一条记录
type SiteAppearanceRecord struct {
	ID                   uint8  `gorm:"column:id;primaryKey;autoIncrement:false;not null;default:1;check:chk_site_appearance_singleton,id = 1;comment:外观配置 ID，固定为 1"`
	DesktopBackgroundURL string `gorm:"column:desktop_background_url;size:1000;not null;default:'';comment:桌面端首页背景图地址，留空使用默认背景"`
	MobileBackgroundURL  string `gorm:"column:mobile_background_url;size:1000;not null;default:'';comment:移动端首页背景图地址，留空使用默认背景"`
	OverlayEnabled       *bool  `gorm:"column:overlay_enabled;not null;default:true;comment:是否启用首页背景蒙版"`
	HomepageTitle        string `gorm:"column:homepage_title;size:80;not null;default:'Mossline';comment:首页标题，同时用作站点名称"`
	HomepageSubtitle     string `gorm:"column:homepage_subtitle;size:160;not null;default:'个人博客，写生活与技术。';comment:首页简介，留空时隐藏"`
}

func (SiteAppearanceRecord) TableName() string { return "site_appearance" }
func (SiteAppearanceRecord) TableComment() string {
	return "站点外观与首页文案，固定一条记录"
}
