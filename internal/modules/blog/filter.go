package blog

import "gorm.io/gorm"

// Filter 为分类和标签应用相同的启用状态及关键词筛选
func Filter(query *gorm.DB, admin bool, status, search string) *gorm.DB {
	if !admin || status == "active" {
		query = query.Where("status = ?", "active")
	} else if status == "disabled" {
		query = query.Where("status = ?", "disabled")
	}
	if search != "" {
		needle := "%" + search + "%"
		query = query.Where("name LIKE ? OR slug LIKE ? OR description LIKE ?", needle, needle, needle)
	}
	return query
}

// StatusValue 将分类和标签的启用开关转换为数据库状态
func StatusValue(active bool) string {
	if active {
		return "active"
	}
	return "disabled"
}
