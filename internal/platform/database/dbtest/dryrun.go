// dbtest 提供无需连接 MySQL 的 GORM 查询测试工具
package dbtest

import (
	"testing"

	"gorm.io/driver/mysql"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

// DryRun 返回仅生成 SQL 的 MySQL 连接和读取最近一条 SQL 的函数
func DryRun(t testing.TB) (*gorm.DB, func() string) {
	t.Helper()
	trace := logger.Recorder.New()
	db, err := gorm.Open(mysql.New(mysql.Config{SkipInitializeWithVersion: true}), &gorm.Config{
		DisableAutomaticPing: true, DryRun: true, SkipDefaultTransaction: true, Logger: trace,
	})
	if err != nil {
		t.Fatal(err)
	}
	pool, err := db.DB()
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { pool.Close() })
	return db, func() string { return trace.SQL }
}
