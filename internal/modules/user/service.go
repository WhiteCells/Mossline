package user

import (
	"context"
	"errors"

	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

var (
	ErrProtected      = errors.New("protected user")
	ErrDisableSelf    = errors.New("cannot disable current user")
	ErrInvalidStatus  = errors.New("invalid user status")
	ErrEmptySelection = errors.New("no users selected")
)

type Service struct{ db *gorm.DB }

func NewService(db *gorm.DB) *Service { return &Service{db: db} }

// Create 未提供角色和状态时默认创建启用的编辑者
func (s *Service) Create(ctx context.Context, input CreateRequest) (User, error) {
	if input.Role == "" {
		input.Role = "editor"
	}
	if input.Status == "" {
		input.Status = "active"
	}
	if fields := validateFields(input, true); len(fields) > 0 {
		return User{}, fields
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(input.Password), bcrypt.DefaultCost)
	if err != nil {
		return User{}, err
	}
	return s.insert(ctx, input, hash)
}

// Update 只修改已提供的字段，密码为空时保留原密码
func (s *Service) Update(ctx context.Context, actorID, id uint64, input UpdateRequest) (User, error) {
	return s.applyUpdate(ctx, id, input, func(current User, lastAdmin bool) error {
		return validateUpdate(actorID, current, input, lastAdmin)
	})
}

// SetStatus 仅检查状态和账号保护规则，不要求补全已有的资料字段
func (s *Service) SetStatus(ctx context.Context, actorID, id uint64, status string) (User, error) {
	if !validStatus(status) {
		return User{}, ErrInvalidStatus
	}
	if actorID == id && status == "disabled" {
		return User{}, ErrDisableSelf
	}
	return s.applyUpdate(ctx, id, UpdateRequest{Status: &status}, func(_ User, lastAdmin bool) error {
		if lastAdmin && status == "disabled" {
			return ErrProtected
		}
		return nil
	})
}

// applyUpdate 在同一事务中锁定资料、检查变更并写入，普通资料更新只锁定目标用户
func (s *Service) applyUpdate(ctx context.Context, id uint64, input UpdateRequest, validate func(current User, lastAdmin bool) error) (User, error) {
	var updated User
	err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var lastAdmin bool
		if input.Role != nil || input.Status != nil {
			admins, err := lockActiveAdmins(tx)
			if err != nil {
				return err
			}
			lastAdmin = len(admins) == 1 && admins[id]
		}
		current, err := lockUser(tx, id)
		if err != nil {
			return err
		}
		if err := validate(current, lastAdmin); err != nil {
			return err
		}
		var hash []byte
		if input.Password != nil && *input.Password != "" {
			hash, err = bcrypt.GenerateFromPassword([]byte(*input.Password), bcrypt.DefaultCost)
			if err != nil {
				return err
			}
		}
		updated, err = updateUser(tx, id, input, hash)
		return err
	})
	if err != nil {
		return User{}, err
	}
	return updated, nil
}

// Delete 批量软删除用户并移除会话，任一用户受保护或不存在时整批回滚
func (s *Service) Delete(ctx context.Context, actorID uint64, ids []uint64) error {
	if len(ids) == 0 {
		return ErrEmptySelection
	}
	return s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		admins, err := lockActiveAdmins(tx)
		if err != nil {
			return err
		}
		targets, err := deletionTargets(actorID, ids, admins)
		if err != nil {
			return err
		}
		return deleteUsers(tx, targets)
	})
}
