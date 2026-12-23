package auth

import (
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"

	"mossline/internal/platform/httpx"
)

const ContextUserKey = "mossline.auth.user"

// CurrentUser 读取鉴权中间件写入的登录身份，未登录时返回 false
func CurrentUser(c *gin.Context) (User, bool) {
	value, ok := c.Get(ContextUserKey)
	if !ok {
		return User{}, false
	}
	user, ok := value.(User)
	return user, ok
}

// Guards 由应用统一创建，各模块只选择路由需要的登录和角色条件
type Guards struct {
	Optional gin.HandlerFunc
	SignedIn gin.HandlerFunc
	Editor   gin.HandlerFunc
	Admin    gin.HandlerFunc
}

func NewGuards(service *Service) Guards {
	return Guards{
		Optional: service.guard(true, nil),
		SignedIn: service.guard(false, nil),
		Editor:   service.guard(false, CanEdit),
		Admin:    service.guard(false, func(user User) bool { return user.Role == "admin" }),
	}
}

// CanReadUnpublished 只依据已认证的身份决定读取范围
func CanReadUnpublished(c *gin.Context) bool {
	user, ok := CurrentUser(c)
	return ok && CanEdit(user)
}

// guard 允许可选登录的请求省略令牌，提供令牌后必须通过会话校验
func (s *Service) guard(optional bool, allowed func(User) bool) gin.HandlerFunc {
	return func(c *gin.Context) {
		token := BearerToken(c)
		if optional && token == "" {
			c.Next()
			return
		}
		user, err := s.Authenticate(c.Request.Context(), token)
		if err != nil {
			httpx.Failure(c, http.StatusUnauthorized, "UNAUTHORIZED", "登录已过期或无效，请重新登录", nil)
			c.Abort()
			return
		}
		if allowed != nil && !allowed(user) {
			httpx.Failure(c, http.StatusForbidden, "FORBIDDEN", "当前账号没有执行该操作的权限", nil)
			c.Abort()
			return
		}
		c.Set(ContextUserKey, user)
		c.Next()
	}
}

// BearerToken 提取 Authorization 中的 Bearer 令牌，格式不符时返回空字符串
func BearerToken(c *gin.Context) string {
	header := strings.TrimSpace(c.GetHeader("Authorization"))
	parts := strings.Fields(header)
	if len(parts) != 2 || !strings.EqualFold(parts[0], "Bearer") {
		return ""
	}
	return parts[1]
}
