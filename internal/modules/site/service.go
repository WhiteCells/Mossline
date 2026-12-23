// site 管理站点的关于页面和外观设置
package site

import (
	"context"
	"strings"
	"time"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"

	"mossline/internal/modules/attachment"
	"mossline/internal/platform/apperr"
	"mossline/internal/platform/database"
)

type Service struct {
	db *gorm.DB
}

func NewService(db *gorm.DB) *Service { return &Service{db: db} }

// GetAbout 读取固定 ID 的关于页面，公开模式只允许读取已发布内容
func (s *Service) GetAbout(ctx context.Context, includeDraft bool) (About, error) {
	query := s.db.WithContext(ctx).Model(&AboutRecord{})
	if !includeDraft {
		query = query.Where("status = 'published'")
	}
	var item About
	err := query.Take(&item, 1).Error
	return item, database.Classify(err)
}

// SaveAbout 新增或覆盖单例关于页面，并在同一事务中同步附件引用
func (s *Service) SaveAbout(ctx context.Context, userID uint64, input AboutInput) (About, error) {
	if input.Status != "draft" && input.Status != "published" {
		return About{}, apperr.ErrInvalid
	}
	now := time.Now().UTC()
	record := AboutRecord{
		ID: 1, Content: input.Content, ContentType: "markdown", Status: input.Status,
		UpdatedBy: &userID, CreatedAt: now, UpdatedAt: now,
	}
	// 仅在首次发布时填写发布时间，退回草稿和再次发布均保留该时间
	updates := clause.AssignmentColumns([]string{"content", "content_type", "status", "updated_by", "updated_at"})
	if input.Status == "published" {
		record.PublishedAt = &now
		updates = append(updates, clause.Assignment{
			Column: clause.Column{Name: "published_at"},
			Value:  gorm.Expr("COALESCE(published_at, ?)", now),
		})
	}
	err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Clauses(clause.OnConflict{DoUpdates: updates}).Create(&record).Error; err != nil {
			return err
		}
		return attachment.SyncReferences(ctx, tx, "about", 1, input.AttachmentRelationKey, "关于页面", input.Content)
	})
	if err != nil {
		return About{}, err
	}
	return s.GetAbout(ctx, true)
}

func readAppearance(db *gorm.DB) (SiteAppearance, error) {
	var item SiteAppearance
	err := db.Model(&SiteAppearanceRecord{}).Take(&item, 1).Error
	return item, err
}

func (s *Service) GetAppearance(ctx context.Context) (SiteAppearance, error) {
	return readAppearance(s.db.WithContext(ctx))
}

// SaveAppearance 在同一事务中更新外观、同步两端的背景图引用并读取最新配置
func (s *Service) SaveAppearance(ctx context.Context, input SiteAppearanceInput) (SiteAppearance, error) {
	input.DesktopBackgroundURL = strings.TrimSpace(input.DesktopBackgroundURL)
	input.MobileBackgroundURL = strings.TrimSpace(input.MobileBackgroundURL)
	title, titleOK := normalizeHomepageText(input.HomepageTitle, maxHomepageTitle, defaultHomepageTitle)
	subtitle, subtitleOK := normalizeHomepageText(input.HomepageSubtitle, maxHomepageSubtitle, "")
	if !titleOK || !subtitleOK || input.OverlayEnabled == nil || len(input.AttachmentRelationKey) > 64 ||
		!validBackgroundURL(input.DesktopBackgroundURL) || !validBackgroundURL(input.MobileBackgroundURL) {
		return SiteAppearance{}, apperr.ErrInvalid
	}

	changes := map[string]any{
		"desktop_background_url": input.DesktopBackgroundURL,
		"mobile_background_url":  input.MobileBackgroundURL,
		"overlay_enabled":        *input.OverlayEnabled,
	}
	if title != nil {
		changes["homepage_title"] = *title
	}
	if subtitle != nil {
		changes["homepage_subtitle"] = *subtitle
	}
	var item SiteAppearance
	err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Model(&SiteAppearanceRecord{ID: 1}).Updates(changes).Error; err != nil {
			return err
		}
		backgrounds := input.DesktopBackgroundURL + "\n" + input.MobileBackgroundURL
		if err := attachment.SyncReferences(ctx, tx, "site", 1, input.AttachmentRelationKey, "首页背景", backgrounds); err != nil {
			return err
		}
		var err error
		item, err = readAppearance(tx)
		return err
	})
	if err != nil {
		return SiteAppearance{}, err
	}
	return item, nil
}
