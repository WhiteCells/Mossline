package user

import (
	"net/mail"
	"strings"

	"mossline/internal/platform/security"
)

type validationErrors map[string][]string

func (validationErrors) Error() string { return "invalid user fields" }

func validStatus(status string) bool { return status == "active" || status == "disabled" }

func validateFields(input CreateRequest, requirePassword bool) validationErrors {
	fields := validationErrors{}
	username := strings.TrimSpace(input.Username)
	if len(username) < 3 || len(username) > 64 {
		fields["username"] = []string{"用户名长度应为 3 到 64 位"}
	}
	if strings.TrimSpace(input.Nickname) == "" {
		fields["nickname"] = []string{"请输入昵称"}
	}
	if _, err := mail.ParseAddress(input.Email); err != nil {
		fields["email"] = []string{"请输入有效邮箱"}
	}
	if input.Role != "admin" && input.Role != "editor" && input.Role != "viewer" {
		fields["role"] = []string{"角色不正确"}
	}
	if !validStatus(input.Status) {
		fields["status"] = []string{"状态不正确"}
	}
	if requirePassword || input.Password != "" {
		if err := security.ValidatePassword(input.Password); err != nil {
			fields["password"] = []string{"密码需为 8-72 位并同时包含字母和数字"}
		}
	}
	return fields
}

// validateUpdate 合并部分更新字段，收集用户资料和账号保护规则的全部校验错误
func validateUpdate(actorID uint64, current User, input UpdateRequest, lastAdmin bool) error {
	merged := CreateRequest{Username: current.Username, Nickname: current.Nickname, Email: current.Email, Role: current.Role, Status: current.Status}
	if input.Username != nil {
		merged.Username = *input.Username
	}
	if input.Nickname != nil {
		merged.Nickname = *input.Nickname
	}
	if input.Email != nil {
		merged.Email = *input.Email
	}
	if input.Role != nil {
		merged.Role = *input.Role
	}
	if input.Status != nil {
		merged.Status = *input.Status
	}
	if input.Password != nil {
		merged.Password = *input.Password
	}
	fields := validateFields(merged, false)
	if actorID == current.ID && input.Status != nil && *input.Status == "disabled" {
		fields["status"] = []string{"不能禁用当前登录用户"}
	}
	if lastAdmin && (merged.Role != "admin" || merged.Status != "active") {
		fields["role"] = []string{"不能降级或禁用最后一个管理员"}
	}
	if len(fields) > 0 {
		return fields
	}
	return nil
}

// deletionTargets 对批量操作按用户去重，同一管理员只能在剩余人数中扣除一次
func deletionTargets(actorID uint64, ids []uint64, admins map[uint64]bool) ([]uint64, error) {
	targets := make([]uint64, 0, len(ids))
	seen := make(map[uint64]bool, len(ids))
	remaining := len(admins)
	for _, id := range ids {
		if id == actorID {
			return nil, ErrProtected
		}
		if seen[id] {
			continue
		}
		seen[id] = true
		targets = append(targets, id)
		if admins[id] {
			remaining--
		}
	}
	if remaining == 0 {
		return nil, ErrProtected
	}
	return targets, nil
}
