// database 负责 GORM 连接、MySQL 迁移和通用查询操作
package database

import (
	"context"
	"fmt"
	"time"

	"gorm.io/driver/mysql"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"

	"mossline/internal/platform/config"
)

// Open 初始化 GORM 连接池并在八秒内验证 MySQL 连接
func Open(cfg config.Database) (*gorm.DB, error) {
	db, err := gorm.Open(mysql.New(mysql.Config{DSN: cfg.DSN(), SkipInitializeWithVersion: true}), &gorm.Config{
		DisableAutomaticPing: true,
		NowFunc:              func() time.Time { return time.Now().UTC() },
		// 错误交由调用者处理，避免将含密码哈希和会话信息的 SQL 写入日志
		Logger: logger.Discard,
	})
	if err != nil {
		return nil, fmt.Errorf("initialize GORM: %w", err)
	}
	pool, err := db.DB()
	if err != nil {
		return nil, err
	}
	pool.SetMaxOpenConns(cfg.MaxOpenConns)
	pool.SetMaxIdleConns(cfg.MaxIdleConns)
	pool.SetConnMaxLifetime(cfg.ConnMaxLifetime)
	pool.SetConnMaxIdleTime(cfg.ConnMaxIdleTime)
	ctx, cancel := context.WithTimeout(context.Background(), 8*time.Second)
	defer cancel()
	if err := pool.PingContext(ctx); err != nil {
		pool.Close()
		return nil, fmt.Errorf("connect to MySQL: %w", err)
	}
	return db, nil
}
