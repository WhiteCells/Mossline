package content

import (
	"database/sql"
	"time"
)

// Service 提供公开站点与管理端共用的内容业务操作
type Service struct {
	db       *sql.DB
	location *time.Location
}

func NewService(db *sql.DB, location *time.Location) *Service {
	if location == nil {
		location = time.UTC
	}
	return &Service{db: db, location: location}
}
