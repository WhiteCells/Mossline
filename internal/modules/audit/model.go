package audit

import (
	"encoding/json"
	"time"

	"mossline/internal/modules/user"
)

// AuditLogRecord 对应用户操作审计日志
type AuditLogRecord struct {
	ID           uint64          `gorm:"column:id;primaryKey;autoIncrement;not null;comment:审计记录 ID"`
	ActorID      *uint64         `gorm:"column:actor_id;index:idx_audit_logs_actor_created,priority:1;comment:操作用户 ID，关联 users.id"`
	Action       string          `gorm:"column:action;size:100;not null;index:idx_audit_logs_action_created,priority:1;comment:操作名称，接口操作记录请求方法和路由模板"`
	ResourceType string          `gorm:"column:resource_type;size:64;not null;index:idx_audit_logs_resource_created,priority:1;comment:操作对象类型，接口请求记为 api"`
	ResourceID   *uint64         `gorm:"column:resource_id;index:idx_audit_logs_resource_created,priority:2;comment:操作对象 ID，未指定时为空"`
	Summary      *string         `gorm:"column:summary;size:500;comment:操作摘要，接口操作记录实际请求路径"`
	IPAddress    *string         `gorm:"column:ip_address;size:45;comment:客户端 IP 地址"`
	UserAgent    *string         `gorm:"column:user_agent;size:500;comment:客户端发送的 User-Agent 标识"`
	Metadata     json.RawMessage `gorm:"column:metadata;type:json;comment:操作的附加信息，采用 JSON 格式"`
	CreatedAt    time.Time       `gorm:"column:created_at;precision:6;not null;default:CURRENT_TIMESTAMP(6);index:idx_audit_logs_actor_created,priority:2;index:idx_audit_logs_resource_created,priority:3;index:idx_audit_logs_action_created,priority:2;index:idx_audit_logs_created_at;comment:操作记录时间"`

	Actor *user.UserRecord `gorm:"foreignKey:ActorID;references:ID;constraint:fk_audit_logs_actor,OnDelete:SET NULL" json:"-"`
}

func (AuditLogRecord) TableName() string    { return "audit_logs" }
func (AuditLogRecord) TableComment() string { return "用户操作审计日志" }
