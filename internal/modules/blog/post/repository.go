package post

import (
	"context"
	"time"

	"gorm.io/gorm"

	"mossline/internal/modules/blog"
	"mossline/internal/modules/blog/category"
	"mossline/internal/modules/blog/tag"
	"mossline/internal/platform/apperr"
	"mossline/internal/platform/database"
)

const publicPost = "posts.status = 'published' AND posts.published_at IS NOT NULL AND posts.published_at <= NOW(6)"

// postRow 在一次查询中加载作者摘要和可选的分类，标签按页另行加载
type postRow struct {
	PostRecord
	Author   UserSummary       `gorm:"embedded;embeddedPrefix:user_"`
	Category category.Category `gorm:"embedded;embeddedPrefix:cat_"`
}

func withRelations(query *gorm.DB) *gorm.DB {
	return query.Select(`posts.*, u.id AS user_id, u.username AS user_username, u.nickname AS user_nickname,
		c.id AS cat_id, c.name AS cat_name, c.slug AS cat_slug, c.description AS cat_description,
		c.parent_id AS cat_parent_id, c.sort_order AS cat_sort, c.status = 'active' AS cat_activate,
		c.created_at AS cat_created_at, c.updated_at AS cat_updated_at`).
		Joins("JOIN users u ON u.id = posts.author_id").
		Joins("LEFT JOIN categories c ON c.id = posts.category_id")
}

func (row *postRow) view() Post {
	item := Post{
		ID: row.ID, Title: row.Title, Slug: row.Slug,
		Desc: valueOr(row.Description, ""), Cover: valueOr(row.CoverURL, ""),
		Content: row.Content, ContentType: row.ContentType, Status: row.Status,
		IsTop: row.IsTop, ViewCount: row.ViewCount, Author: row.Author, Tags: []tag.Tag{},
		SEOTitle: valueOr(row.SEOTitle, ""), SEODescription: valueOr(row.SEODescription, ""),
		PublishedAt: row.PublishedAt, CreatedAt: row.CreatedAt, UpdatedAt: row.UpdatedAt,
	}
	if row.CategoryID != nil {
		c := row.Category
		item.Category = &c
	}
	return item
}

func (s *Service) queryPosts(ctx context.Context, opt ListQuery) ([]Post, int64, error) {
	query := s.db.WithContext(ctx).Model(&PostRecord{})
	if !opt.Admin {
		query = query.Where(publicPost)
	} else if opt.Status != "" {
		query = query.Where("posts.status = ?", opt.Status)
	}
	if opt.Search != "" {
		needle := "%" + opt.Search + "%"
		query = query.Where("posts.title LIKE ? OR posts.slug LIKE ? OR posts.description LIKE ? OR posts.content LIKE ?",
			needle, needle, needle, needle)
	}
	if opt.Category != "" {
		query = query.Where(`EXISTS (SELECT 1 FROM categories fc WHERE fc.id = posts.category_id
			AND (CAST(fc.id AS CHAR) = ? OR fc.slug = ? OR fc.name = ?))`, opt.Category, opt.Category, opt.Category)
	}
	if opt.Tag != "" {
		query = query.Where(`EXISTS (SELECT 1 FROM post_tags pt JOIN tags t ON t.id = pt.tag_id
			WHERE pt.post_id = posts.id AND (CAST(t.id AS CHAR) = ? OR t.slug = ? OR t.name = ?))`,
			opt.Tag, opt.Tag, opt.Tag)
	}
	if opt.DateFrom != "" {
		query = query.Where("posts.published_at >= ?", opt.DateFrom)
	}
	if opt.DateTo != "" {
		query = query.Where("posts.published_at < DATE_ADD(?, INTERVAL 1 DAY)", opt.DateTo)
	}
	order := database.OrderBy(opt.Sort, opt.Order, "posts.published_at", map[string]string{
		"title": "posts.title", "status": "posts.status", "view_count": "posts.view_count",
		"published_at": "posts.published_at", "created_at": "posts.created_at", "updated_at": "posts.updated_at",
	})
	if !opt.Admin {
		query = query.Order("posts.is_top DESC")
	}
	rows, total, err := database.Page[postRow](query.Order(order), opt.Page, opt.Size, withRelations)
	if err != nil {
		return nil, 0, err
	}
	items := make([]Post, len(rows))
	for i := range rows {
		items[i] = rows[i].view()
	}
	return items, total, nil
}

func (s *Service) find(ctx context.Context, id uint64, identifier string) (Post, error) {
	query := s.db.WithContext(ctx).Model(&PostRecord{})
	if id == 0 {
		query = query.Where("posts.slug = ?", identifier).Where(publicPost)
	} else {
		query = query.Where("posts.id = ?", id)
	}
	var row postRow
	if err := withRelations(query).Take(&row).Error; err != nil {
		return Post{}, database.Classify(err)
	}
	return row.view(), nil
}

// loadTags 在文章查询释放连接后一次读出本页标签，保持每篇文章的标签按名称排序
func (s *Service) loadTags(ctx context.Context, posts map[uint64]*Post) error {
	if len(posts) == 0 {
		return nil
	}
	ids := make([]uint64, 0, len(posts))
	for id := range posts {
		ids = append(ids, id)
	}
	var rows []struct {
		PostID uint64
		tag.Tag
	}
	err := s.db.WithContext(ctx).Model(&tag.TagRecord{}).
		Select(`pt.post_id, tags.id, tags.name, tags.slug, tags.description, tags.status = 'active' AS activate,
			tags.created_at, tags.updated_at`).
		Joins("JOIN post_tags pt ON pt.tag_id = tags.id").Where("pt.post_id IN ?", ids).
		Order("pt.post_id, tags.name").Find(&rows).Error
	if err != nil {
		return err
	}
	for _, row := range rows {
		item := posts[row.PostID]
		item.Tags = append(item.Tags, row.Tag)
	}
	return nil
}

func (s *Service) countView(ctx context.Context, id uint64) error {
	return s.db.WithContext(ctx).Model(&PostRecord{}).Where("id = ?", id).
		UpdateColumn("view_count", gorm.Expr("view_count + 1")).Error
}

func checkRelations(tx *gorm.DB, value postValues) error {
	if value.categoryID != nil {
		var count int64
		if err := tx.Model(&category.CategoryRecord{}).Where("id = ?", *value.categoryID).Count(&count).Error; err != nil {
			return err
		}
		if count == 0 {
			return apperr.ErrInvalid
		}
	}
	// 输入已去重，一次统计即可确认全部标签存在
	if len(value.tagIDs) > 0 {
		var count int64
		if err := tx.Model(&tag.TagRecord{}).Where("id IN ?", value.tagIDs).Count(&count).Error; err != nil {
			return err
		}
		if count != int64(len(value.tagIDs)) {
			return apperr.ErrInvalid
		}
	}
	return nil
}

func store(tx *gorm.DB, id, authorID uint64, value postValues, now time.Time) (uint64, error) {
	record := PostRecord{
		ID: id, AuthorID: authorID, CategoryID: value.categoryID, Title: value.title, Slug: value.slug,
		Description: database.NullableString(value.desc), CoverURL: database.NullableString(value.cover),
		SEOTitle: database.NullableString(value.seoTitle), SEODescription: database.NullableString(value.seoDescription),
		Content: value.content, ContentType: value.contentType, Status: value.status,
		IsTop: value.isTop, PublishedAt: value.publishedAt, CreatedAt: now, UpdatedAt: now,
	}
	if id == 0 {
		err := tx.Create(&record).Error
		return record.ID, database.Classify(err)
	}
	// 显式选择可编辑字段，允许写入 false 和 NULL，保留作者及浏览量
	result := tx.Select("category_id", "title", "slug", "description", "cover_url", "seo_title", "seo_description",
		"content", "content_type", "status", "is_top", "published_at").Updates(&record)
	return id, database.RequireChange(result)
}

func replaceTags(tx *gorm.DB, id uint64, tagIDs []uint64, now time.Time) error {
	if err := tx.Where("post_id = ?", id).Delete(&blog.PostTagRecord{}).Error; err != nil {
		return err
	}
	if len(tagIDs) == 0 {
		return nil
	}
	links := make([]blog.PostTagRecord, len(tagIDs))
	for i, tagID := range tagIDs {
		links[i] = blog.PostTagRecord{PostID: id, TagID: tagID, CreatedAt: now}
	}
	return database.Classify(tx.Create(&links).Error)
}

func (s *Service) updateStatus(ctx context.Context, ids []uint64, status string) error {
	fields := map[string]any{"status": status}
	if status == "published" {
		fields["published_at"] = gorm.Expr("CASE WHEN published_at IS NULL OR published_at > NOW(6) THEN NOW(6) ELSE published_at END")
	}
	return s.db.WithContext(ctx).Model(&PostRecord{}).Where("id IN ?", ids).Updates(fields).Error
}

// PublishDue 按应用传入的统一时间发布到期文章
func PublishDue(ctx context.Context, db *gorm.DB, now time.Time) error {
	return db.WithContext(ctx).Model(&PostRecord{}).
		Where("status = ? AND published_at IS NOT NULL AND published_at <= ?", "scheduled", now).
		UpdateColumn("status", "published").Error
}
