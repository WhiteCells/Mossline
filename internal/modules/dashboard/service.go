package dashboard

import (
	"context"
	"errors"
	"fmt"
	"runtime"
	"time"

	"gorm.io/gorm"

	"mossline/internal/modules/audit"
	"mossline/internal/modules/blog/post"
)

var (
	errRecentPosts = errors.New("recent posts")
	errStorage     = errors.New("attachment storage")
	errOperations  = errors.New("recent operations")
)

type Service struct {
	db      *gorm.DB
	posts   *post.Service
	started time.Time
}

func NewService(db *gorm.DB, posts *post.Service, started time.Time) *Service {
	return &Service{db: db, posts: posts, started: started}
}

// Overview 汇总管理端数据，任何一项读取失败时不返回残缺的统计
func (s *Service) Overview(ctx context.Context) (Overview, error) {
	stats, err := counts(ctx, s.db)
	if err != nil {
		return Overview{}, err
	}
	query := post.ListQuery{Admin: true}
	query.Page, query.Size = 1, 6
	query.Sort, query.Order = "updated_at", "desc"
	posts, _, err := s.posts.List(ctx, query)
	if err != nil {
		return Overview{}, fmt.Errorf("%w: %w", errRecentPosts, err)
	}
	used, err := storageUsed(ctx, s.db)
	if err != nil {
		return Overview{}, fmt.Errorf("%w: %w", errStorage, err)
	}
	operations, err := audit.Recent(ctx, s.db, 10)
	if err != nil {
		return Overview{}, fmt.Errorf("%w: %w", errOperations, err)
	}
	return Overview{
		Stats:            stats,
		RecentPosts:      posts,
		RecentOperations: operations,
		Storage:          Storage{Used: used},
		System: System{
			API:      "healthy",
			Database: "MySQL 已连接",
			Cache:    "未启用",
			Uptime:   int64(time.Since(s.started).Seconds()),
			Go:       runtime.Version(),
		},
	}, nil
}
