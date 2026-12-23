package auth

import "time"

// SessionRecord 对应用户登录会话
type SessionRecord struct {
	ID         string     `gorm:"column:id;primaryKey;type:char(36);not null;comment:会话 ID，36 位十六进制随机字符串"`
	UserID     uint64     `gorm:"column:user_id;not null;index:idx_sessions_user_expires,priority:1;comment:登录用户 ID，关联 users.id"`
	TokenHash  string     `gorm:"column:token_hash;type:char(64) character set ascii collate ascii_bin;not null;uniqueIndex:uq_sessions_token_hash;comment:会话令牌的 SHA-256 摘要，以十六进制存储" json:"-"`
	ExpiresAt  time.Time  `gorm:"column:expires_at;precision:6;not null;index:idx_sessions_user_expires,priority:2;index:idx_sessions_expires_at;comment:会话失效时间"`
	LastSeenAt *time.Time `gorm:"column:last_seen_at;precision:6;comment:最近一次会话验证成功的时间，空值表示尚未记录"`
	CreatedAt  time.Time  `gorm:"column:created_at;precision:6;not null;default:CURRENT_TIMESTAMP(6);comment:会话创建时间"`
}

func (SessionRecord) TableName() string    { return "sessions" }
func (SessionRecord) TableComment() string { return "用户登录会话" }
