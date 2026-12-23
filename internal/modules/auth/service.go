package auth

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"strings"
	"time"

	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

var (
	ErrInvalidCredentials = errors.New("invalid credentials")
	ErrAccountDisabled    = errors.New("account disabled")
	ErrInvalidSession     = errors.New("invalid session")
)

type Service struct {
	db         *gorm.DB
	sessionTTL time.Duration
}

const (
	defaultSessionTTL = 24 * time.Hour
	tokenBytes        = 32
)

// NewService 使用配置中的会话有效期，未提供有效值时回退到二十四小时
func NewService(db *gorm.DB, sessionTTL time.Duration) *Service {
	if sessionTTL <= 0 {
		sessionTTL = defaultSessionTTL
	}
	return &Service{db: db, sessionTTL: sessionTTL}
}

func tokenHash(token string) string {
	sum := sha256.Sum256([]byte(token))
	return hex.EncodeToString(sum[:])
}

// randomToken 使用密码学随机源生成指定字节数的十六进制令牌
func randomToken(bytes int) (string, error) {
	buffer := make([]byte, bytes)
	if _, err := rand.Read(buffer); err != nil {
		return "", err
	}
	return hex.EncodeToString(buffer), nil
}

// Login 使用用户名或邮箱校验密码，创建会话后返回原始令牌
// 数据库仅保存令牌摘要，原始令牌只在本次登录响应中返回
func (s *Service) Login(ctx context.Context, identifier, password string) (LoginResponse, error) {
	user, passwordHash, err := s.loginUser(ctx, strings.TrimSpace(identifier))
	if errors.Is(err, gorm.ErrRecordNotFound) {
		// 未知账号也执行 bcrypt 比较，以减小可用于枚举账号的响应时间差异
		_ = bcrypt.CompareHashAndPassword([]byte("$2a$10$7EqJtq98hPqEX7fNZaFWoO5QwQFQ5QwQFQ5QwQFQ5QwQFQ5QwQFQO"), []byte(password))
		return LoginResponse{}, ErrInvalidCredentials
	}
	if err != nil {
		return LoginResponse{}, err
	}
	if user.Status != "active" {
		return LoginResponse{}, ErrAccountDisabled
	}
	if bcrypt.CompareHashAndPassword([]byte(passwordHash), []byte(password)) != nil {
		return LoginResponse{}, ErrInvalidCredentials
	}

	token, err := randomToken(tokenBytes)
	if err != nil {
		return LoginResponse{}, err
	}
	sessionID, err := randomToken(18)
	if err != nil {
		return LoginResponse{}, err
	}
	now := time.Now().UTC()
	session := SessionRecord{
		ID: sessionID, UserID: user.ID, TokenHash: tokenHash(token),
		ExpiresAt: now.Add(s.sessionTTL), CreatedAt: now,
	}
	if err := s.db.WithContext(ctx).Create(&session).Error; err != nil {
		return LoginResponse{}, err
	}
	decorateUser(&user)
	return LoginResponse{Token: token, User: user}, nil
}

// Authenticate 检查令牌摘要、会话有效期和账号状态，并尽力更新访问时间
func (s *Service) Authenticate(ctx context.Context, token string) (User, error) {
	if token == "" {
		return User{}, ErrInvalidSession
	}
	hash := tokenHash(token)
	now := time.Now().UTC()
	user, err := s.sessionUser(ctx, hash, now)
	if errors.Is(err, gorm.ErrRecordNotFound) || (err == nil && user.Status != "active") {
		return User{}, ErrInvalidSession
	}
	if err != nil {
		return User{}, err
	}
	decorateUser(&user)
	_ = s.db.WithContext(ctx).Model(&SessionRecord{}).Where("token_hash = ?", hash).Update("last_seen_at", now).Error
	return user, nil
}

// Logout 删除令牌对应的会话，空令牌或已注销令牌可重复调用
func (s *Service) Logout(ctx context.Context, token string) error {
	if token == "" {
		return nil
	}
	return s.db.WithContext(ctx).Where("token_hash = ?", tokenHash(token)).Delete(&SessionRecord{}).Error
}
