package site

import "time"

// About 是站点唯一的关于页面，草稿仅对管理员和编辑者可见
type About struct {
	ID          uint8      `json:"id"`
	Content     string     `json:"content"`
	ContentType string     `json:"content_type"`
	Status      string     `json:"status"`
	PublishedAt *time.Time `json:"published_at"`
	CreatedAt   time.Time  `json:"created_at"`
	UpdatedAt   time.Time  `json:"updated_at"`
}

// SiteAppearance 是前台公开的外观配置，不包含管理端信息
type SiteAppearance struct {
	HomepageTitle        string `json:"homepage_title"`
	HomepageSubtitle     string `json:"homepage_subtitle"`
	DesktopBackgroundURL string `json:"desktop_background_url"`
	MobileBackgroundURL  string `json:"mobile_background_url"`
	OverlayEnabled       bool   `json:"overlay_enabled"`
}
