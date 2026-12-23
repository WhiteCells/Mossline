package app

import (
	"mossline/internal/modules/attachment"
	"mossline/internal/modules/audit"
	"mossline/internal/modules/auth"
	"mossline/internal/modules/blog"
	"mossline/internal/modules/blog/category"
	"mossline/internal/modules/blog/post"
	"mossline/internal/modules/blog/tag"
	"mossline/internal/modules/friend"
	"mossline/internal/modules/moment"
	"mossline/internal/modules/site"
	"mossline/internal/modules/user"
	"mossline/internal/platform/database"
)

// models 集中注册业务表，数据库基础设施无需依赖具体模块
func models() []database.Model {
	return []database.Model{
		user.UserRecord{}, auth.SessionRecord{},
		category.CategoryRecord{}, tag.TagRecord{}, post.PostRecord{}, blog.PostTagRecord{},
		moment.MomentRecord{}, friend.FriendRecord{},
		site.AboutRecord{}, site.SiteAppearanceRecord{},
		attachment.AttachmentRecord{}, attachment.AttachmentRefRecord{}, audit.AuditLogRecord{},
	}
}
