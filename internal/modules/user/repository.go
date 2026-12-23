package user

import (
	"context"
	"strings"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"

	"mossline/internal/modules/auth"
	"mossline/internal/platform/apperr"
	"mossline/internal/platform/database"
)

// 用户管理接口只查询展示字段，密码哈希留在认证流程中读取
const userColumns = "id, username, email, nickname, avatar_url AS avatar, bio, role, status, created_at, updated_at"

func (s *Service) List(ctx context.Context, query ListQuery) ([]User, int64, error) {
	db := s.db.WithContext(ctx).Model(&UserRecord{})
	if query.Search != "" {
		pattern := "%" + query.Search + "%"
		db = db.Where("(username LIKE ? OR nickname LIKE ? OR email LIKE ?)", pattern, pattern, pattern)
	}
	if query.Role != "" {
		db = db.Where("role = ?", query.Role)
	}
	if query.Status != "" {
		db = db.Where("status = ?", query.Status)
	}
	order := database.OrderBy(query.Sort, query.Order, "created_at", map[string]string{
		"id": "id", "username": "username", "nickname": "nickname", "email": "email",
		"role": "role", "status": "status", "created_at": "created_at", "updated_at": "updated_at",
	})
	return database.Page[User](db.Select(userColumns).Order(order), query.Page, query.Size)
}

func (s *Service) Get(ctx context.Context, id uint64) (User, error) {
	return readUser(s.db.WithContext(ctx), id)
}

func readUser(db *gorm.DB, id uint64) (User, error) {
	var value User
	err := db.Model(&UserRecord{}).Select(userColumns).Where("id = ?", id).Take(&value).Error
	return value, database.Classify(err)
}

func lockUser(tx *gorm.DB, id uint64) (User, error) {
	return readUser(tx.Clauses(clause.Locking{Strength: "UPDATE"}), id)
}

func (s *Service) insert(ctx context.Context, input CreateRequest, hash []byte) (User, error) {
	record := UserRecord{
		Username: input.Username, Nickname: input.Nickname, Email: database.NullableString(input.Email),
		AvatarURL: database.NullableString(input.Avatar), Bio: database.NullableString(input.Bio),
		Role: input.Role, Status: input.Status, PasswordHash: string(hash),
	}
	if err := s.db.WithContext(ctx).Create(&record).Error; err != nil {
		return User{}, database.Classify(err)
	}
	return s.Get(ctx, record.ID)
}

// lockActiveAdmins 锁定启用的管理员，再锁定操作目标，让并发降级、禁用和删除按同一顺序判断剩余管理员
func lockActiveAdmins(tx *gorm.DB) (map[uint64]bool, error) {
	var ids []uint64
	err := tx.Model(&UserRecord{}).Clauses(clause.Locking{Strength: "UPDATE"}).
		Where("role = ? AND status = ?", "admin", "active").Order("id").Pluck("id", &ids).Error
	if err != nil {
		return nil, err
	}
	admins := make(map[uint64]bool, len(ids))
	for _, id := range ids {
		admins[id] = true
	}
	return admins, nil
}

// updateUser 使用显式字段集合保留清空头像或简介的意图，省略的字段不参与更新
func updateUser(tx *gorm.DB, id uint64, input UpdateRequest, hash []byte) (User, error) {
	changes := map[string]any{}
	if input.Username != nil {
		changes["username"] = strings.TrimSpace(*input.Username)
	}
	if input.Nickname != nil {
		changes["nickname"] = strings.TrimSpace(*input.Nickname)
	}
	if input.Email != nil {
		changes["email"] = database.NullableString(*input.Email)
	}
	if input.Avatar != nil {
		changes["avatar_url"] = database.NullableString(*input.Avatar)
	}
	if input.Bio != nil {
		changes["bio"] = database.NullableString(*input.Bio)
	}
	if input.Role != nil {
		changes["role"] = *input.Role
	}
	if input.Status != nil {
		changes["status"] = *input.Status
	}
	if len(hash) > 0 {
		changes["password_hash"] = string(hash)
	}
	if len(changes) > 0 {
		if err := tx.Model(&UserRecord{}).Where("id = ?", id).Updates(changes).Error; err != nil {
			return User{}, database.Classify(err)
		}
	}
	return readUser(tx, id)
}

// deleteUsers 通过受影响行数核对所有目标，任一用户不存在时由调用方回滚整批变更
func deleteUsers(tx *gorm.DB, ids []uint64) error {
	result := tx.Where("id IN ?", ids).Delete(&UserRecord{})
	if result.Error != nil {
		return result.Error
	}
	if result.RowsAffected != int64(len(ids)) {
		return apperr.ErrNotFound
	}
	return tx.Where("user_id IN ?", ids).Delete(&auth.SessionRecord{}).Error
}
