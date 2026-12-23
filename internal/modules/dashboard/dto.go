package dashboard

import (
	"mossline/internal/modules/audit"
	"mossline/internal/modules/blog/post"
)

type Overview struct {
	Stats            Stats             `json:"stats"`
	RecentPosts      []post.Post       `json:"recent_posts"`
	RecentOperations []audit.Operation `json:"recent_operations"`
	Storage          Storage           `json:"storage"`
	System           System            `json:"system"`
}

type Stats struct {
	Users       int64 `json:"users"`
	Posts       int64 `json:"posts"`
	Categories  int64 `json:"categories"`
	Tags        int64 `json:"tags"`
	Moments     int64 `json:"moments"`
	Attachments int64 `json:"attachments"`
}

type Storage struct {
	Used int64 `json:"used" doc:"未删除附件的总大小，单位为字节"`
}

type System struct {
	API      string `json:"api"`
	Database string `json:"database"`
	Cache    string `json:"cache"`
	Uptime   int64  `json:"uptime" doc:"服务运行秒数"`
	Go       string `json:"go"`
}
