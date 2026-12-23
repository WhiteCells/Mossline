package blog

import "time"

// PostTagRecord 对应文章与标签的多对多关联
type PostTagRecord struct {
	PostID    uint64    `gorm:"column:post_id;primaryKey;autoIncrement:false;not null;index:idx_post_tags_tag_post,priority:2;comment:文章 ID，关联 posts.id"`
	TagID     uint64    `gorm:"column:tag_id;primaryKey;autoIncrement:false;not null;index:idx_post_tags_tag_post,priority:1;comment:标签 ID，关联 tags.id"`
	CreatedAt time.Time `gorm:"column:created_at;precision:6;not null;default:CURRENT_TIMESTAMP(6);comment:文章与标签建立关联的时间"`
}

func (PostTagRecord) TableName() string    { return "post_tags" }
func (PostTagRecord) TableComment() string { return "文章与标签的多对多关联" }
