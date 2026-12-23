package user

import (
	"time"

	"gorm.io/gorm"

	"mossline/internal/modules/auth"
)

// UserRecord 对应用户账号与个人资料
type UserRecord struct {
	ID           uint64         `gorm:"column:id;primaryKey;autoIncrement;not null;comment:用户 ID"`
	Username     string         `gorm:"column:username;size:64;not null;uniqueIndex:uq_users_username;comment:登录用户名"`
	Email        *string        `gorm:"column:email;size:255;uniqueIndex:uq_users_email;comment:邮箱地址，也可用于登录"`
	PasswordHash string         `gorm:"column:password_hash;size:255;not null;comment:登录密码的 bcrypt 哈希值" json:"-"`
	Nickname     string         `gorm:"column:nickname;size:100;not null;default:'';comment:用户显示名称"`
	AvatarURL    *string        `gorm:"column:avatar_url;size:500;comment:头像地址"`
	Bio          *string        `gorm:"column:bio;size:500;comment:个人简介"`
	Role         string         `gorm:"column:role;type:enum('admin','editor','viewer');not null;default:'viewer';index:idx_users_role_deleted,priority:1;comment:账号角色，admin 为管理员，editor 为编辑者，viewer 为只读用户"`
	Status       string         `gorm:"column:status;type:enum('active','disabled');not null;default:'active';index:idx_users_status_deleted,priority:1;comment:账号状态，active 为启用，disabled 为禁用"`
	CreatedAt    time.Time      `gorm:"column:created_at;precision:6;not null;default:CURRENT_TIMESTAMP(6);index:idx_users_created_at;comment:创建时间"`
	UpdatedAt    time.Time      `gorm:"column:updated_at;precision:6;not null;default:CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6);comment:最后更新时间"`
	DeletedAt    gorm.DeletedAt `gorm:"column:deleted_at;precision:6;index:idx_users_status_deleted,priority:2;index:idx_users_role_deleted,priority:2;comment:软删除时间，空值表示未删除"`

	Sessions []auth.SessionRecord `gorm:"foreignKey:UserID;references:ID;constraint:fk_sessions_user,OnDelete:CASCADE" json:"-"`
}

func (UserRecord) TableName() string    { return "users" }
func (UserRecord) TableComment() string { return "用户账号与个人资料" }
