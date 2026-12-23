package config

import (
	"os"
	"strings"
	"testing"
	"time"
)

// clearConfigEnv 隔离终端中已经导出的应用配置，避免影响配置测试
func clearConfigEnv(t *testing.T) {
	t.Helper()
	for _, entry := range os.Environ() {
		key, _, _ := strings.Cut(entry, "=")
		if strings.HasPrefix(key, "ML_") {
			t.Setenv(key, "")
		}
	}
}

func TestLoadDefaults(t *testing.T) {
	clearConfigEnv(t)
	cfg, err := Load()
	if err != nil {
		t.Fatalf("Load() error = %v", err)
	}
	if cfg.Database.Port != 3306 || cfg.Database.Name != "mossline" {
		t.Fatalf("unexpected database defaults: %+v", cfg.Database)
	}
	if !strings.Contains(cfg.Database.DSN(), "parseTime=true") {
		t.Fatalf("DSN() must enable time parsing: %s", cfg.Database.DSN())
	}
	if cfg.Storage.MaxUploadBytes != 20<<20 {
		t.Fatalf("MaxUploadBytes = %d", cfg.Storage.MaxUploadBytes)
	}
	if cfg.Auth.SessionTTL != 24*time.Hour {
		t.Fatalf("SessionTTL = %s", cfg.Auth.SessionTTL)
	}
	if cfg.Database.Location != time.UTC {
		t.Fatalf("Location = %v", cfg.Database.Location)
	}
	if cfg.Server.Address != ":8081" {
		t.Fatalf("Server.Address = %q", cfg.Server.Address)
	}
	if cfg.Server.ReadTimeout != 15*time.Second || cfg.Server.WriteTimeout != 30*time.Second || cfg.Server.ShutdownTimeout != 10*time.Second {
		t.Fatalf("unexpected server timeouts: %+v", cfg.Server)
	}
}

func TestLoadRejectsInvalidValues(t *testing.T) {
	clearConfigEnv(t)
	t.Setenv("ML_DATABASE_PORT", "not-a-port")
	t.Setenv("ML_AUTH_SESSION_TTL", "later")
	t.Setenv("ML_DATABASE_TIMEZONE", "Not/AZone")

	_, err := Load()
	if err == nil || !strings.Contains(err.Error(), "ML_DATABASE_PORT") || !strings.Contains(err.Error(), "ML_AUTH_SESSION_TTL") || !strings.Contains(err.Error(), "ML_DATABASE_TIMEZONE") {
		t.Fatalf("Load() error = %v", err)
	}
}

func TestLoadNamespacedConfig(t *testing.T) {
	clearConfigEnv(t)
	directory := t.TempDir()
	for key, value := range map[string]string{
		"ML_ENV":                      Production,
		"ML_DATABASE_HOST":            "mysql",
		"ML_DATABASE_PORT":            "3308",
		"ML_DATABASE_USERNAME":        "app-user",
		"ML_DATABASE_PASSWORD":        "test-password-$-with-spaces ",
		"ML_DATABASE_TIMEZONE":        "Asia/Shanghai",
		"ML_BOOTSTRAP_ADMIN_USERNAME": "initial-admin",
		"ML_BOOTSTRAP_ADMIN_PASSWORD": "initial-password-$-123",
		"ML_BOOTSTRAP_ADMIN_EMAIL":    "admin@example.com",
		"ML_AUTH_SESSION_TTL":         "12h",
		"ML_STORAGE_LOCAL_DIR":        directory,
		"ML_STORAGE_PUBLIC_URL":       "/files/",
		"ML_STORAGE_MAX_UPLOAD_BYTES": "1024",
		"ML_CORS_ALLOWED_ORIGINS":     "https://example.com",
		"ML_CORS_ALLOW_CREDENTIALS":   "true",
	} {
		t.Setenv(key, value)
	}
	cfg, err := Load()
	if err != nil {
		t.Fatal(err)
	}
	if cfg.Environment != Production || cfg.Server.Address != ":8081" {
		t.Fatal("application and HTTP configuration was not loaded")
	}
	if cfg.Database.Host != "mysql" || cfg.Database.Port != 3308 || cfg.Database.User != "app-user" || cfg.Database.Password != "test-password-$-with-spaces " {
		t.Fatal("database configuration was not loaded intact")
	}
	if cfg.Database.Location.String() != "Asia/Shanghai" || !strings.Contains(cfg.Database.DSN(), "loc=Asia") || !strings.Contains(cfg.Database.DSN(), "time_zone=") {
		t.Fatalf("database timezone was not applied to DSN: %s", cfg.Database.DSN())
	}
	if cfg.Auth.BootstrapAdminUsername != "initial-admin" || cfg.Auth.BootstrapAdminPassword != "initial-password-$-123" || cfg.Auth.BootstrapAdminEmail != "admin@example.com" || cfg.Auth.SessionTTL != 12*time.Hour {
		t.Fatal("authentication configuration was not loaded")
	}
	if cfg.Storage.LocalDirectory != directory || cfg.Storage.PublicURLPrefix != "/files" || cfg.Storage.MaxUploadBytes != 1024 || !cfg.CORS.AllowCredentials || len(cfg.CORS.AllowedOrigins) != 1 {
		t.Fatal("storage and CORS configuration was not loaded")
	}
}

func TestLoadIgnoresLegacyEnv(t *testing.T) {
	clearConfigEnv(t)
	t.Setenv("DB_USER", "root")
	t.Setenv("DB_PORT", "invalid")
	t.Setenv("DATABASE_URL", "invalid")
	t.Setenv("APP_ENV", "invalid")
	t.Setenv("SERVER_ADDR", ":9999")
	cfg, err := Load()
	if err != nil {
		t.Fatal(err)
	}
	if cfg.Database.User != "mossline" || cfg.Database.Port != 3306 || cfg.Database.URL != "" || cfg.Environment != Development || cfg.Server.Address != ":8081" {
		t.Fatal("legacy environment variables must not affect application configuration")
	}
}

func TestLoadNamespacedDSN(t *testing.T) {
	clearConfigEnv(t)
	dsn := "app:password@tcp(db.example.com:3306)/content?parseTime=true"
	t.Setenv("ML_DATABASE_DSN", dsn)
	t.Setenv("ML_DATABASE_HOST", "ignored-host")
	cfg, err := Load()
	if err != nil {
		t.Fatal(err)
	}
	if cfg.Database.DSN() != dsn {
		t.Fatal("explicit DSN must override individual connection settings")
	}
}

func TestValidateRejectsWildcardCredentialedCORS(t *testing.T) {
	cfg := Config{
		Environment: Development,
		Database:    Database{Host: "localhost", Name: "mossline", User: "mossline", MaxOpenConns: 1},
		Auth:        Auth{SessionTTL: 1},
		Storage:     Storage{LocalDirectory: "uploads", PublicURLPrefix: "/uploads", MaxUploadBytes: 1, AllowedMIMETypes: []string{"image/png"}},
		CORS:        CORS{AllowedOrigins: []string{"*"}, AllowCredentials: true},
	}

	if err := cfg.Validate(); err == nil || !strings.Contains(err.Error(), "cannot contain *") {
		t.Fatalf("Validate() error = %v", err)
	}
}

func TestZoneOffset(t *testing.T) {
	if got := zoneOffset(time.UTC); got != "+00:00" {
		t.Fatalf("zoneOffset(UTC) = %q", got)
	}
	shanghai, err := time.LoadLocation("Asia/Shanghai")
	if err != nil {
		t.Fatal(err)
	}
	if got := zoneOffset(shanghai); got != "+08:00" {
		t.Fatalf("zoneOffset(Asia/Shanghai) = %q", got)
	}
	if got := zoneOffset(time.FixedZone("", -(5*60+30)*60)); got != "-05:30" {
		t.Fatalf("zoneOffset(-05:30) = %q", got)
	}
}
