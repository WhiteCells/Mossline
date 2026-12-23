package post

import (
	"testing"

	"mossline/internal/modules/blog/category"
)

func TestPostRowView(t *testing.T) {
	row := postRow{
		PostRecord: PostRecord{ID: 17, Title: "文章标题", AuthorID: 5},
		Author:     UserSummary{ID: 5, Username: "writer", Nickname: "作者"},
	}
	item := row.view()
	if item.Category != nil || item.Tags == nil || len(item.Tags) != 0 || item.Desc != "" || item.Cover != "" {
		t.Fatalf("unexpected empty relations or optional text: %+v", item)
	}

	desc, cover, seo := "摘要", "/uploads/cover.png", "搜索标题"
	row.Description, row.CoverURL, row.SEOTitle = &desc, &cover, &seo
	row.Category = category.Category{ID: 11, Name: "分类", Activate: true}
	row.CategoryID = &row.Category.ID
	item = row.view()
	if item.ID != row.ID || item.Author != row.Author || item.Category == nil || *item.Category != row.Category ||
		item.Desc != desc || item.Cover != cover || item.SEOTitle != seo {
		t.Fatalf("joined fields were lost: %+v", item)
	}
}
