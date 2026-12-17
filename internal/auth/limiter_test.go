package auth

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
)

func limiterRouter(state *loginLimiterState) *gin.Engine {
	gin.SetMode(gin.TestMode)
	router := gin.New()
	router.POST("/login", state.middleware(), func(c *gin.Context) {
		if c.GetHeader("X-Success") == "1" {
			c.Status(http.StatusOK)
			return
		}
		c.Status(http.StatusUnauthorized)
	})
	return router
}

func performLogin(router *gin.Engine, success bool) *httptest.ResponseRecorder {
	request := httptest.NewRequest(http.MethodPost, "/login", nil)
	request.RemoteAddr = "192.0.2.10:1234"
	if success {
		request.Header.Set("X-Success", "1")
	}
	response := httptest.NewRecorder()
	router.ServeHTTP(response, request)
	return response
}

func TestLoginLimiterBlocksAfterFailures(t *testing.T) {
	state := newLoginLimiterState()
	now := time.Date(2026, time.December, 17, 12, 0, 0, 0, time.UTC)
	state.now = func() time.Time { return now }
	router := limiterRouter(state)
	for i := 0; i < loginFailureLimit; i++ {
		if response := performLogin(router, false); response.Code != http.StatusUnauthorized {
			t.Fatalf("attempt %d status = %d", i+1, response.Code)
		}
	}
	response := performLogin(router, false)
	if response.Code != http.StatusTooManyRequests {
		t.Fatalf("blocked status = %d", response.Code)
	}
	var body struct {
		ErrorCode string `json:"error_code"`
	}
	if err := json.Unmarshal(response.Body.Bytes(), &body); err != nil || body.ErrorCode != "TOO_MANY_ATTEMPTS" {
		t.Fatalf("unexpected body: %s", response.Body.String())
	}
	now = now.Add(loginFailureWindow + time.Second)
	if response := performLogin(router, false); response.Code != http.StatusUnauthorized {
		t.Fatalf("after window status = %d", response.Code)
	}
}

func TestLoginLimiterSuccessClearsFailures(t *testing.T) {
	state := newLoginLimiterState()
	router := limiterRouter(state)
	for i := 0; i < loginFailureLimit-1; i++ {
		performLogin(router, false)
	}
	if response := performLogin(router, true); response.Code != http.StatusOK {
		t.Fatalf("success status = %d", response.Code)
	}
	for i := 0; i < loginFailureLimit-1; i++ {
		if response := performLogin(router, false); response.Code != http.StatusUnauthorized {
			t.Fatalf("attempt %d should not be blocked", i+1)
		}
	}
}

func TestLoginLimiterEvictsOldEntries(t *testing.T) {
	state := newLoginLimiterState()
	state.capacity = 2
	now := time.Date(2026, time.December, 17, 12, 0, 0, 0, time.UTC)
	for i, key := range []string{"a", "b", "c"} {
		state.recordFailure(key, now.Add(time.Duration(i)*time.Second))
	}
	state.mu.Lock()
	size := len(state.buckets)
	state.mu.Unlock()
	if size > state.capacity {
		t.Fatalf("bucket size = %d, capacity = %d", size, state.capacity)
	}
}
