package audit

import (
	"context"
	"time"

	"gorm.io/gorm"
)

type entry struct {
	actorID   uint64
	action    string
	summary   string
	ip        string
	userAgent string
}

func insert(ctx context.Context, db *gorm.DB, e entry) error {
	return db.WithContext(ctx).Create(&AuditLogRecord{
		ActorID: &e.actorID, Action: e.action, ResourceType: "api",
		Summary: &e.summary, IPAddress: &e.ip, UserAgent: &e.userAgent,
	}).Error
}

// Operation 仅包含控制台展示的审计字段
type Operation struct {
	ID        uint64    `json:"id"`
	Action    string    `json:"action"`
	Operator  string    `json:"operator"`
	CreatedAt time.Time `json:"created_at"`
}

// Recent 按时间倒序读取最近操作，操作者不存在时保留记录并返回空昵称
func Recent(ctx context.Context, db *gorm.DB, limit int) ([]Operation, error) {
	var operations []Operation
	err := db.WithContext(ctx).Model(&AuditLogRecord{}).
		Select("audit_logs.id, audit_logs.action, COALESCE(u.nickname, '') AS operator, audit_logs.created_at").
		Joins("LEFT JOIN users AS u ON u.id = audit_logs.actor_id").
		Order("audit_logs.created_at DESC").Limit(limit).Find(&operations).Error
	return operations, err
}
