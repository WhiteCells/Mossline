package auth

// CanEdit 判断用户是否拥有内容编辑及未公开附件预览权限
func CanEdit(user User) bool {
	return user.Role == "admin" || user.Role == "editor"
}

func permissionsForRole(role string) []string {
	switch role {
	case "admin":
		return []string{"*"}
	case "editor":
		return []string{"content:read", "content:write", "attachment:write"}
	default:
		return []string{"content:read"}
	}
}

func decorateUser(user *User) {
	user.Roles = []string{user.Role}
	user.Permissions = permissionsForRole(user.Role)
}
