package site

type AboutInput struct {
	Content               string `json:"content"`
	Status                string `json:"status" required:"false"`
	AttachmentRelationKey string `json:"attachment_relation_key" required:"false"`
}

type SiteAppearanceInput struct {
	HomepageTitle         *string `json:"homepage_title" required:"false" maxLength:"80" doc:"首页标题。省略时保持原值，留空恢复 Mossline。"`
	HomepageSubtitle      *string `json:"homepage_subtitle" required:"false" maxLength:"160" doc:"首页简介。省略时保持原值，留空时隐藏简介。"`
	DesktopBackgroundURL  string  `json:"desktop_background_url" maxLength:"1000"`
	MobileBackgroundURL   string  `json:"mobile_background_url" maxLength:"1000"`
	OverlayEnabled        *bool   `json:"overlay_enabled"`
	AttachmentRelationKey string  `json:"attachment_relation_key" required:"false" maxLength:"64"`
}
