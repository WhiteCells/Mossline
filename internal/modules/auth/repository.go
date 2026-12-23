package auth

import (
	"context"
	"time"
)

// 登录和会话校验共享身份字段，仅登录时读取密码哈希
const identityColumns = "u.id, u.username, u.email, u.nickname, u.avatar_url AS avatar, u.role, u.status, u.created_at, u.updated_at"

func (s *Service) loginUser(ctx context.Context, identifier string) (User, string, error) {
	var account struct {
		User
		PasswordHash string
	}
	err := s.db.WithContext(ctx).Table("users AS u").
		Select(identityColumns+", u.password_hash").
		Where("u.deleted_at IS NULL AND (u.username = ? OR u.email = ?)", identifier, identifier).
		Take(&account).Error
	return account.User, account.PasswordHash, err
}

func (s *Service) sessionUser(ctx context.Context, hash string, now time.Time) (User, error) {
	var user User
	err := s.db.WithContext(ctx).Model(&SessionRecord{}).
		Select(identityColumns).
		Joins("JOIN users AS u ON u.id = sessions.user_id").
		Where("sessions.token_hash = ? AND sessions.expires_at > ? AND u.deleted_at IS NULL", hash, now).
		Take(&user).Error
	return user, err
}
