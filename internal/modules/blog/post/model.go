package post

import (
	"time"

	"gorm.io/gorm"

	"mossline/internal/modules/blog"
	"mossline/internal/modules/blog/category"
	"mossline/internal/modules/user"
)

// PostRecord 对应博客文章及发布信息
type PostRecord struct {
	ID             uint64         `gorm:"column:id;primaryKey;autoIncrement;not null;comment:文章 ID"`
	AuthorID       uint64         `gorm:"column:author_id;not null;index:idx_posts_author_deleted,priority:1;comment:作者 ID，关联 users.id"`
	CategoryID     *uint64        `gorm:"column:category_id;index:idx_posts_category_status,priority:1;comment:所属分类 ID，关联 categories.id，空值表示未分类"`
	Title          string         `gorm:"column:title;size:255;not null;index:ft_posts_title_description,class:FULLTEXT,priority:1;comment:文章标题"`
	Slug           string         `gorm:"column:slug;size:255;not null;uniqueIndex:uq_posts_slug;comment:文章固定链接中的唯一标识"`
	Description    *string        `gorm:"column:description;type:text;index:ft_posts_title_description,class:FULLTEXT,priority:2;comment:文章摘要"`
	CoverURL       *string        `gorm:"column:cover_url;size:500;comment:文章封面图地址"`
	SEOTitle       *string        `gorm:"column:seo_title;size:255;comment:搜索引擎展示标题"`
	SEODescription *string        `gorm:"column:seo_description;size:500;comment:搜索引擎展示摘要"`
	Content        string         `gorm:"column:content;type:longtext;not null;comment:文章正文"`
	ContentType    string         `gorm:"column:content_type;type:enum('markdown','html');not null;default:'markdown';comment:正文格式，支持 Markdown 和 HTML"`
	Status         string         `gorm:"column:status;type:enum('draft','published','scheduled','offline');not null;default:'draft';index:idx_posts_category_status,priority:2;index:idx_posts_status_published,priority:1;comment:发布状态，draft 为草稿，published 为已发布，scheduled 为定时发布，offline 为已下线"`
	IsTop          bool           `gorm:"column:is_top;not null;default:false;index:idx_posts_top_published,priority:1;comment:是否在公开文章列表置顶"`
	ViewCount      uint64         `gorm:"column:view_count;not null;default:0;comment:公开文章详情的浏览次数"`
	PublishedAt    *time.Time     `gorm:"column:published_at;precision:6;index:idx_posts_status_published,priority:2;index:idx_posts_top_published,priority:2;comment:文章发布时间，定时发布时为计划发布时间"`
	CreatedAt      time.Time      `gorm:"column:created_at;precision:6;not null;default:CURRENT_TIMESTAMP(6);comment:创建时间"`
	UpdatedAt      time.Time      `gorm:"column:updated_at;precision:6;not null;default:CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6);index:idx_posts_updated_at;comment:最后更新时间"`
	DeletedAt      gorm.DeletedAt `gorm:"column:deleted_at;precision:6;index:idx_posts_author_deleted,priority:2;index:idx_posts_category_status,priority:3;index:idx_posts_status_published,priority:3;index:idx_posts_top_published,priority:3;comment:软删除时间，空值表示未删除"`

	AuthorRecord   *user.UserRecord         `gorm:"foreignKey:AuthorID;references:ID;constraint:fk_posts_author,OnDelete:RESTRICT" json:"-"`
	CategoryRecord *category.CategoryRecord `gorm:"foreignKey:CategoryID;references:ID;constraint:fk_posts_category,OnDelete:SET NULL" json:"-"`
	TagLinks       []blog.PostTagRecord     `gorm:"foreignKey:PostID;references:ID;constraint:fk_post_tags_post,OnDelete:CASCADE" json:"-"`
}

func (PostRecord) TableName() string    { return "posts" }
func (PostRecord) TableComment() string { return "博客文章及发布信息" }
