package attachment

import (
	"context"
	"errors"
	"fmt"
	"os"
	"path/filepath"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"

	"mossline/internal/platform/config"
)

var (
	ErrNotFound   = errors.New("attachment not found")
	ErrReferenced = errors.New("attachment is referenced")
	ErrInvalid    = errors.New("invalid attachment")
)

type Service struct {
	db      *gorm.DB
	storage config.Storage
}

func NewService(db *gorm.DB, storage config.Storage) *Service {
	return &Service{db: db, storage: storage}
}

// List 查询附件及已保存内容的引用，临时上传关联不计入已引用筛选
func (s *Service) List(ctx context.Context, opt ListQuery) ([]Attachment, int64, error) {
	items, total, err := s.queryAttachments(ctx, opt)
	if err != nil {
		return nil, 0, err
	}
	if err := s.populateAttachments(ctx, items); err != nil {
		return nil, 0, err
	}
	return items, total, nil
}

func (s *Service) Get(ctx context.Context, id uint64) (Attachment, error) {
	var items []Attachment
	query := s.db.WithContext(ctx).Model(&AttachmentRecord{}).Where("attachments.id = ?", id)
	if err := withUploader(query).Find(&items).Error; err != nil {
		return Attachment{}, err
	}
	if len(items) == 0 {
		return Attachment{}, ErrNotFound
	}
	if err := s.populateAttachments(ctx, items); err != nil {
		return Attachment{}, err
	}
	return items[0], nil
}

// Rename 仅修改展示名称，保留存储路径和公开地址
func (s *Service) Rename(ctx context.Context, id uint64, name string) (Attachment, error) {
	name = safeDisplayName(name)
	if name == "attachment" {
		return Attachment{}, ErrInvalid
	}
	result := s.db.WithContext(ctx).Model(&AttachmentRecord{}).Where("id = ?", id).Update("original_name", name)
	if result.Error != nil {
		return Attachment{}, result.Error
	}
	if result.RowsAffected == 0 {
		return Attachment{}, ErrNotFound
	}
	return s.Get(ctx, id)
}

// Delete 拒绝删除被已保存内容引用的附件，先提交软删除再移除本地文件
// 文件移除失败时尝试恢复记录，数据库和文件系统之间不具备原子事务
func (s *Service) Delete(ctx context.Context, id uint64) error {
	var record AttachmentRecord
	err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).Select("id", "storage_key").Take(&record, id).Error
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return ErrNotFound
		}
		if err != nil {
			return err
		}
		if err := checkUnreferenced(tx, []uint64{id}); err != nil {
			return err
		}
		return tx.Delete(&record).Error
	})
	if err != nil {
		return err
	}
	path := filepath.Join(s.storage.LocalDirectory, filepath.FromSlash(record.StorageKey))
	if err := os.Remove(path); err != nil && !errors.Is(err, os.ErrNotExist) {
		restoreErr := s.db.WithContext(ctx).Unscoped().Model(&record).Update("deleted_at", nil).Error
		if restoreErr != nil {
			return fmt.Errorf("file removal failed: %w, restore record: %w", err, restoreErr)
		}
		return fmt.Errorf("file removal failed and record was restored: %w", err)
	}
	return nil
}

// DeleteBatch 先检查全部附件的引用，再逐个删除
// 中途失败会保留此前已完成的删除，不保证整批回滚
func (s *Service) DeleteBatch(ctx context.Context, ids []uint64) error {
	if len(ids) == 0 {
		return nil
	}
	if err := checkUnreferenced(s.db.WithContext(ctx), ids); err != nil {
		return err
	}
	for _, id := range ids {
		if err := s.Delete(ctx, id); err != nil {
			return err
		}
	}
	return nil
}
