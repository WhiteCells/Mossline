package user

import (
	"context"
	"errors"
	"fmt"

	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"

	"mossline/internal/platform/config"
	"mossline/internal/platform/security"
)

// BootstrapAdmin 在初始化配置齐全且没有未删除用户时创建首个管理员
// 已有用户时不重复创建，配置全部为空时跳过初始化
func BootstrapAdmin(ctx context.Context, db *gorm.DB, cfg config.Auth) error {
	if cfg.BootstrapAdminUsername == "" && cfg.BootstrapAdminPassword == "" && cfg.BootstrapAdminEmail == "" {
		return nil
	}
	if cfg.BootstrapAdminUsername == "" || cfg.BootstrapAdminPassword == "" || cfg.BootstrapAdminEmail == "" {
		return errors.New("ML_BOOTSTRAP_ADMIN_USERNAME, ML_BOOTSTRAP_ADMIN_PASSWORD, and ML_BOOTSTRAP_ADMIN_EMAIL must be provided together")
	}
	if err := security.ValidatePassword(cfg.BootstrapAdminPassword); err != nil {
		return fmt.Errorf("bootstrap administrator password: %w", err)
	}
	db = db.WithContext(ctx)
	var count int64
	if err := db.Model(&UserRecord{}).Count(&count).Error; err != nil {
		return err
	}
	if count > 0 {
		return nil
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(cfg.BootstrapAdminPassword), bcrypt.DefaultCost)
	if err != nil {
		return err
	}
	return db.Create(&UserRecord{
		Username: cfg.BootstrapAdminUsername, Nickname: cfg.BootstrapAdminUsername,
		Email: &cfg.BootstrapAdminEmail, PasswordHash: string(hash),
		Role: "admin", Status: "active",
	}).Error
}
