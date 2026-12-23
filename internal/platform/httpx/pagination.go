package httpx

import (
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"
)

type Pagination struct {
	Page       int   `json:"page"`
	Size       int   `json:"size"`
	Total      int64 `json:"total"`
	TotalPages int   `json:"total_pages"`
	HasMore    bool  `json:"has_more"`
}

// NewPagination 计算分页信息，size 必须为正数，空列表也保留一页
func NewPagination(page, size int, total int64) Pagination {
	pages := int((total + int64(size) - 1) / int64(size))
	if pages < 1 {
		pages = 1
	}
	return Pagination{Page: page, Size: size, Total: total, TotalPages: pages, HasMore: page < pages}
}

// ParsePagination 规范化页码和每页数量，默认每页二十条，最多二百条
func ParsePagination(c *gin.Context) (page, size int) {
	page, _ = strconv.Atoi(c.DefaultQuery("page", "1"))
	size, _ = strconv.Atoi(c.DefaultQuery("size", "20"))
	if page < 1 {
		page = 1
	}
	if size < 1 {
		size = 20
	}
	if size > 200 {
		size = 200
	}
	return page, size
}

// ListParams 仅包含分页、搜索和排序，业务筛选项由各模块的 ListQuery 声明
type ListParams struct {
	Page   int    `query:"page" default:"1" minimum:"1"`
	Size   int    `query:"size" default:"20" minimum:"1" maximum:"200"`
	Search string `query:"search"`
	Sort   string `query:"sort"`
	Order  string `query:"order" enum:"asc,desc"`
}

func ParseListParams(c *gin.Context) ListParams {
	page, size := ParsePagination(c)
	return ListParams{
		Page: page, Size: size, Search: strings.TrimSpace(c.Query("search")),
		Sort: c.Query("sort"), Order: c.Query("order"),
	}
}
