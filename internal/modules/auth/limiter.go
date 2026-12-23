package auth

import (
	"net/http"
	"sync"
	"time"

	"github.com/gin-gonic/gin"

	"mossline/internal/platform/httpx"
)

const (
	loginFailureLimit   = 20
	loginFailureWindow  = 5 * time.Minute
	loginLimiterEntries = 2048
)

type loginAttemptBucket struct {
	count int
	reset time.Time
}

// loginLimiterState 按客户端 IP 统计窗口期内的登录失败次数
// 计数保存在当前进程内，多实例部署需要共享限流存储
type loginLimiterState struct {
	mu       sync.Mutex
	buckets  map[string]loginAttemptBucket
	now      func() time.Time
	limit    int
	window   time.Duration
	capacity int
}

func newLoginLimiterState() *loginLimiterState {
	return &loginLimiterState{
		buckets:  make(map[string]loginAttemptBucket),
		now:      time.Now,
		limit:    loginFailureLimit,
		window:   loginFailureWindow,
		capacity: loginLimiterEntries,
	}
}

func (s *loginLimiterState) blocked(key string, now time.Time) bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	bucket, ok := s.buckets[key]
	if !ok || !now.Before(bucket.reset) {
		if ok {
			delete(s.buckets, key)
		}
		return false
	}
	return bucket.count >= s.limit
}

func (s *loginLimiterState) recordFailure(key string, now time.Time) {
	s.mu.Lock()
	defer s.mu.Unlock()
	bucket := s.buckets[key]
	if !now.Before(bucket.reset) {
		bucket = loginAttemptBucket{reset: now.Add(s.window)}
	}
	bucket.count++
	s.buckets[key] = bucket
	if len(s.buckets) > s.capacity {
		s.pruneLocked(now)
	}
}

func (s *loginLimiterState) clear(key string) {
	s.mu.Lock()
	delete(s.buckets, key)
	s.mu.Unlock()
}

// pruneLocked 删除过期记录，仍超过容量时淘汰最早到期的记录
func (s *loginLimiterState) pruneLocked(now time.Time) {
	for key, bucket := range s.buckets {
		if !now.Before(bucket.reset) {
			delete(s.buckets, key)
		}
	}
	for len(s.buckets) > s.capacity {
		var oldestKey string
		var oldestReset time.Time
		first := true
		for key, bucket := range s.buckets {
			if first || bucket.reset.Before(oldestReset) {
				oldestKey = key
				oldestReset = bucket.reset
				first = false
			}
		}
		delete(s.buckets, oldestKey)
	}
}

func (s *loginLimiterState) middleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		key := c.ClientIP()
		if s.blocked(key, s.now()) {
			httpx.Failure(c, http.StatusTooManyRequests, "TOO_MANY_ATTEMPTS", "登录尝试过于频繁，请稍后再试", nil)
			c.Abort()
			return
		}
		c.Next()
		switch status := c.Writer.Status(); {
		case status == http.StatusUnauthorized:
			s.recordFailure(key, s.now())
		case status < http.StatusBadRequest:
			s.clear(key)
		}
	}
}

// loginLimiter 返回用于登录接口的限流中间件
func loginLimiter() gin.HandlerFunc {
	return newLoginLimiterState().middleware()
}
