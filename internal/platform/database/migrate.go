package database

import (
	"context"
	"fmt"
	"time"

	"gorm.io/driver/mysql"
	"gorm.io/gorm"
	"gorm.io/gorm/schema"
)

// Model 提供 GORM 表名和 MySQL 表注释，列注释由字段的 comment 标签定义
type Model interface {
	TableName() string
	TableComment() string
}

// WithMigrationLock 让同一数据库的多个实例依次建表和初始化数据。
// MySQL 命名锁属于连接，DDL 隐式提交不会释放锁，整个过程只占用一条连接。
func WithMigrationLock(ctx context.Context, db *gorm.DB, run func(*gorm.DB) error) error {
	// 将包含库名的锁名限制在 MySQL 允许的 64 个字符内。
	const name = "SHA2(CONCAT('mossline.init.', DATABASE()), 256)"
	return db.WithContext(ctx).Connection(func(conn *gorm.DB) (err error) {
		conn = conn.Session(&gorm.Session{})
		var acquired int
		if err := conn.Raw("SELECT GET_LOCK(" + name + ", 60)").Row().Scan(&acquired); err != nil {
			return fmt.Errorf("acquire migration lock: %w", err)
		}
		if acquired != 1 {
			return fmt.Errorf("timed out waiting for migration lock")
		}
		defer func() {
			unlockCtx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 5*time.Second)
			defer cancel()
			if unlockErr := conn.WithContext(unlockCtx).Exec("DO RELEASE_LOCK(" + name + ")").Error; unlockErr != nil && err == nil {
				err = fmt.Errorf("release migration lock: %w", unlockErr)
			}
		}()
		return run(conn)
	})
}

// Migrate 按关联顺序建表，补齐缺失的列、索引和约束，再按模型同步注释
func Migrate(ctx context.Context, db *gorm.DB, models []Model) error {
	tx, err := migrationSession(ctx, db)
	if err != nil {
		return err
	}
	values := make([]any, len(models))
	for i, model := range models {
		values[i] = model
	}
	if err := tx.AutoMigrate(values...); err != nil {
		return fmt.Errorf("auto migrate: %w", err)
	}
	return syncComments(db.WithContext(ctx), models)
}

// migrationSession 仅在迁移会话中限制对已有列的操作，保留业务连接的原始方言。
func migrationSession(ctx context.Context, db *gorm.DB) (*gorm.DB, error) {
	dialect, ok := db.Dialector.(*mysql.Dialector)
	if !ok {
		return nil, fmt.Errorf("unsupported migration dialect %T", db.Dialector)
	}
	tx := db.WithContext(ctx)
	tx.Dialector = additiveDialector{dialect}
	return tx.Set("gorm:table_options", " ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"), nil
}

type additiveDialector struct{ *mysql.Dialector }

func (d additiveDialector) Migrator(db *gorm.DB) gorm.Migrator {
	return additiveMigrator{d.Dialector.Migrator(db).(mysql.Migrator)}
}

type additiveMigrator struct{ mysql.Migrator }

// MigrateColumn 仅在列已存在时被 AutoMigrate 调用。跳过驱动的自动修改，
// 避免重复改写带 ON UPDATE 的时间列或清理其他唯一索引。列定义变更需显式处理。
func (additiveMigrator) MigrateColumn(any, *schema.Field, gorm.ColumnType) error {
	return nil
}
