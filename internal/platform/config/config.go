// config 负责加载和校验运行配置
// 只读取 ML_* 进程环境变量，开发环境需自行加载 .env，生产环境由部署工具注入配置
package config

import (
	"errors"
	"fmt"
	"net/url"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"github.com/go-sql-driver/mysql"
)

const (
	Development = "development"
	Test        = "test"
	Production  = "production"
)

type Config struct {
	Environment string
	Server      Server
	Database    Database
	Auth        Auth
	Storage     Storage
	CORS        CORS
}

type Server struct {
	Address         string
	ReadTimeout     time.Duration
	WriteTimeout    time.Duration
	ShutdownTimeout time.Duration
}

type Database struct {
	URL             string
	Host            string
	Port            uint16
	Name            string
	User            string
	Password        string
	Charset         string
	Location        *time.Location
	MaxOpenConns    int
	MaxIdleConns    int
	ConnMaxLifetime time.Duration
	ConnMaxIdleTime time.Duration
}

// DSN 生成 MySQL 连接串，优先使用 ML_DATABASE_DSN 提供的完整配置
func (c Database) DSN() string {
	if c.URL != "" {
		return c.URL
	}

	cfg := mysql.NewConfig()
	cfg.User = c.User
	cfg.Passwd = c.Password
	cfg.Net = "tcp"
	cfg.Addr = fmt.Sprintf("%s:%d", c.Host, c.Port)
	cfg.DBName = c.Name
	cfg.ParseTime = true
	location := c.Location
	if location == nil {
		location = time.UTC
	}
	cfg.Loc = location
	cfg.Collation = c.Charset + "_unicode_ci"
	cfg.Params = map[string]string{
		"charset":   c.Charset,
		"time_zone": "'" + zoneOffset(location) + "'",
	}
	return cfg.FormatDSN()
}

// zoneOffset 返回指定时区当前与 UTC 的偏移，供 MySQL 会话时区使用
func zoneOffset(location *time.Location) string {
	_, offset := time.Now().In(location).Zone()
	sign := "+"
	if offset < 0 {
		sign = "-"
		offset = -offset
	}
	return fmt.Sprintf("%s%02d:%02d", sign, offset/3600, (offset%3600)/60)
}

type Auth struct {
	SessionTTL             time.Duration
	BootstrapAdminUsername string
	BootstrapAdminPassword string
	BootstrapAdminEmail    string
}

type Storage struct {
	LocalDirectory   string
	PublicURLPrefix  string
	MaxUploadBytes   int64
	AllowedMIMETypes []string
}

type CORS struct {
	AllowedOrigins   []string
	AllowCredentials bool
}

// Load 从环境变量读取配置并应用默认值，合并返回解析和校验错误
func Load() (Config, error) {
	var errs []error

	dbPort, err := uint16Value("ML_DATABASE_PORT", 3306)
	if err != nil {
		errs = append(errs, err)
	}
	maxOpen, err := intValue("ML_DATABASE_MAX_OPEN_CONNS", 25)
	if err != nil {
		errs = append(errs, err)
	}
	maxIdle, err := intValue("ML_DATABASE_MAX_IDLE_CONNS", 10)
	if err != nil {
		errs = append(errs, err)
	}
	location, err := locationValue("ML_DATABASE_TIMEZONE", "UTC")
	if err != nil {
		errs = append(errs, err)
	}
	maxUpload, err := int64Value("ML_STORAGE_MAX_UPLOAD_BYTES", 20<<20)
	if err != nil {
		errs = append(errs, err)
	}
	allowCredentials, err := boolValue("ML_CORS_ALLOW_CREDENTIALS", false)
	if err != nil {
		errs = append(errs, err)
	}

	cfg := Config{
		Environment: stringValue("ML_ENV", Development),
		Server: Server{
			Address:         ":8081",
			ReadTimeout:     15 * time.Second,
			WriteTimeout:    30 * time.Second,
			ShutdownTimeout: 10 * time.Second,
		},
		Database: Database{
			URL:             strings.TrimSpace(os.Getenv("ML_DATABASE_DSN")),
			Host:            stringValue("ML_DATABASE_HOST", "127.0.0.1"),
			Port:            dbPort,
			Name:            stringValue("ML_DATABASE_NAME", "mossline"),
			User:            stringValue("ML_DATABASE_USERNAME", "mossline"),
			Password:        os.Getenv("ML_DATABASE_PASSWORD"),
			Charset:         stringValue("ML_DATABASE_CHARSET", "utf8mb4"),
			Location:        location,
			MaxOpenConns:    maxOpen,
			MaxIdleConns:    maxIdle,
			ConnMaxLifetime: durationValue("ML_DATABASE_CONN_MAX_LIFETIME", 30*time.Minute, &errs),
			ConnMaxIdleTime: durationValue("ML_DATABASE_CONN_MAX_IDLE_TIME", 5*time.Minute, &errs),
		},
		Auth: Auth{
			SessionTTL:             durationValue("ML_AUTH_SESSION_TTL", 24*time.Hour, &errs),
			BootstrapAdminUsername: strings.TrimSpace(os.Getenv("ML_BOOTSTRAP_ADMIN_USERNAME")),
			BootstrapAdminPassword: os.Getenv("ML_BOOTSTRAP_ADMIN_PASSWORD"),
			BootstrapAdminEmail:    strings.TrimSpace(os.Getenv("ML_BOOTSTRAP_ADMIN_EMAIL")),
		},
		Storage: Storage{
			LocalDirectory:   filepath.Clean(stringValue("ML_STORAGE_LOCAL_DIR", "./data/uploads")),
			PublicURLPrefix:  strings.TrimRight(stringValue("ML_STORAGE_PUBLIC_URL", "/uploads"), "/"),
			MaxUploadBytes:   maxUpload,
			AllowedMIMETypes: listValue("ML_STORAGE_ALLOWED_MIME_TYPES", []string{"image/jpeg", "image/png", "image/gif", "image/webp", "application/pdf", "text/plain"}),
		},
		CORS: CORS{
			AllowedOrigins:   listValue("ML_CORS_ALLOWED_ORIGINS", []string{"http://localhost:5173", "http://localhost:5174"}),
			AllowCredentials: allowCredentials,
		},
	}

	if err := cfg.Validate(); err != nil {
		errs = append(errs, err)
	}
	return cfg, errors.Join(errs...)
}

// Validate 检查配置范围及跨字段约束，一次返回所有发现的问题
func (c Config) Validate() error {
	var errs []error
	switch c.Environment {
	case Development, Test, Production:
	default:
		errs = append(errs, fmt.Errorf("ML_ENV must be development, test, or production"))
	}
	if c.Database.URL == "" {
		if c.Database.Host == "" || c.Database.Name == "" || c.Database.User == "" {
			errs = append(errs, fmt.Errorf("ML_DATABASE_HOST, ML_DATABASE_NAME, and ML_DATABASE_USERNAME are required when ML_DATABASE_DSN is empty"))
		}
	} else if _, err := mysql.ParseDSN(c.Database.URL); err != nil {
		errs = append(errs, fmt.Errorf("ML_DATABASE_DSN: %w", err))
	}
	if c.Database.MaxOpenConns < 1 {
		errs = append(errs, fmt.Errorf("ML_DATABASE_MAX_OPEN_CONNS must be positive"))
	}
	if c.Database.MaxIdleConns < 0 || c.Database.MaxIdleConns > c.Database.MaxOpenConns {
		errs = append(errs, fmt.Errorf("ML_DATABASE_MAX_IDLE_CONNS must be between zero and ML_DATABASE_MAX_OPEN_CONNS"))
	}
	if c.Auth.SessionTTL <= 0 {
		errs = append(errs, fmt.Errorf("ML_AUTH_SESSION_TTL must be positive"))
	}
	if c.Storage.LocalDirectory == "." || c.Storage.MaxUploadBytes <= 0 {
		errs = append(errs, fmt.Errorf("ML_STORAGE_LOCAL_DIR must name a directory and ML_STORAGE_MAX_UPLOAD_BYTES must be positive"))
	}
	if c.Storage.PublicURLPrefix == "" {
		errs = append(errs, fmt.Errorf("ML_STORAGE_PUBLIC_URL cannot be empty"))
	} else if parsed, err := url.Parse(c.Storage.PublicURLPrefix); err != nil || (parsed.IsAbs() && parsed.Scheme != "http" && parsed.Scheme != "https") {
		errs = append(errs, fmt.Errorf("ML_STORAGE_PUBLIC_URL must be a URL path or an http(s) URL"))
	}
	if len(c.Storage.AllowedMIMETypes) == 0 {
		errs = append(errs, fmt.Errorf("ML_STORAGE_ALLOWED_MIME_TYPES cannot be empty"))
	}
	if c.CORS.AllowCredentials {
		for _, origin := range c.CORS.AllowedOrigins {
			if origin == "*" {
				errs = append(errs, fmt.Errorf("ML_CORS_ALLOWED_ORIGINS cannot contain * when credentials are enabled"))
			}
		}
	}
	return errors.Join(errs...)
}

func stringValue(key, fallback string) string {
	if value := strings.TrimSpace(os.Getenv(key)); value != "" {
		return value
	}
	return fallback
}

func listValue(key string, fallback []string) []string {
	value := strings.TrimSpace(os.Getenv(key))
	if value == "" {
		return append([]string(nil), fallback...)
	}
	parts := strings.Split(value, ",")
	result := make([]string, 0, len(parts))
	for _, part := range parts {
		if item := strings.TrimSpace(part); item != "" {
			result = append(result, item)
		}
	}
	return result
}

func intValue(key string, fallback int) (int, error) {
	value := strings.TrimSpace(os.Getenv(key))
	if value == "" {
		return fallback, nil
	}
	parsed, err := strconv.Atoi(value)
	if err != nil {
		return 0, fmt.Errorf("%s must be an integer: %w", key, err)
	}
	return parsed, nil
}

func int64Value(key string, fallback int64) (int64, error) {
	value := strings.TrimSpace(os.Getenv(key))
	if value == "" {
		return fallback, nil
	}
	parsed, err := strconv.ParseInt(value, 10, 64)
	if err != nil {
		return 0, fmt.Errorf("%s must be an integer: %w", key, err)
	}
	return parsed, nil
}

func uint16Value(key string, fallback uint16) (uint16, error) {
	value := strings.TrimSpace(os.Getenv(key))
	if value == "" {
		return fallback, nil
	}
	parsed, err := strconv.ParseUint(value, 10, 16)
	if err != nil {
		return 0, fmt.Errorf("%s must be a valid port: %w", key, err)
	}
	return uint16(parsed), nil
}

func boolValue(key string, fallback bool) (bool, error) {
	value := strings.TrimSpace(os.Getenv(key))
	if value == "" {
		return fallback, nil
	}
	parsed, err := strconv.ParseBool(value)
	if err != nil {
		return false, fmt.Errorf("%s must be a boolean: %w", key, err)
	}
	return parsed, nil
}

// durationValue 解析带单位的时长，解析失败时记录错误并返回默认值
func durationValue(key string, fallback time.Duration, errs *[]error) time.Duration {
	value := strings.TrimSpace(os.Getenv(key))
	if value == "" {
		return fallback
	}
	parsed, err := time.ParseDuration(value)
	if err != nil {
		*errs = append(*errs, fmt.Errorf("%s must be a duration: %w", key, err))
		return fallback
	}
	return parsed
}

func locationValue(key, fallback string) (*time.Location, error) {
	value := strings.TrimSpace(os.Getenv(key))
	if value == "" {
		value = fallback
	}
	location, err := time.LoadLocation(value)
	if err != nil {
		return time.UTC, fmt.Errorf("%s must be a valid IANA time zone: %w", key, err)
	}
	return location, nil
}
