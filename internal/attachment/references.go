package attachment

import (
	"context"
	"database/sql"
	"strings"
	"time"
)

// SyncReferences 按内容中包含的附件 URL 重建引用，并清除当前编辑关联键的临时引用
// 必须使用内容写入的同一事务，提交和回滚由调用方负责
func SyncReferences(ctx context.Context, tx *sql.Tx, ownerType string, ownerID uint64, relationKey, title, content string) error {
	if !validOwnerType(ownerType) {
		return ErrInvalid
	}
	if relationKey != "" {
		// 清除编辑期间的临时关联，再按提交正文中的附件 URL 重建正式引用
		// 这样从正文移除的图片不会继续被标记为已引用
		if _, err := tx.ExecContext(ctx, `DELETE FROM attachment_refs WHERE owner_type=? AND relation_key=? AND (owner_id IS NULL OR owner_id=?)`, ownerType, relationKey, ownerID); err != nil {
			return err
		}
	}
	if _, err := tx.ExecContext(ctx, `DELETE FROM attachment_refs WHERE owner_type=? AND owner_id=? AND relation_key='content'`, ownerType, ownerID); err != nil {
		return err
	}
	if strings.TrimSpace(content) == "" {
		return nil
	}
	rows, err := tx.QueryContext(ctx, `SELECT id,url FROM attachments WHERE deleted_at IS NULL AND INSTR(?, url) > 0`, content)
	if err != nil {
		return err
	}
	type found struct {
		id  uint64
		url string
	}
	var matches []found
	for rows.Next() {
		var f found
		if err := rows.Scan(&f.id, &f.url); err != nil {
			rows.Close()
			return err
		}
		if containsAttachmentURL(content, f.url) {
			matches = append(matches, f)
		}
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		return err
	}
	rows.Close()
	for _, f := range matches {
		if _, err = tx.ExecContext(ctx, `INSERT IGNORE INTO attachment_refs(attachment_id,owner_type,owner_id,relation_key,title,created_at) VALUES(?,?,?,?,?,?)`, f.id, ownerType, ownerID, "content", title, time.Now().UTC()); err != nil {
			return err
		}
	}
	return nil
}

// containsAttachmentURL 判断内容中是否存在完整的附件 URL，避免把扩展名或路径更长的地址误判为同一附件
func containsAttachmentURL(content, target string) bool {
	if target == "" || len(content) < len(target) {
		return false
	}
	for search := 0; search <= len(content)-len(target); {
		index := strings.Index(content[search:], target)
		if index < 0 {
			return false
		}
		start := search + index
		end := start + len(target)
		if (start == 0 || !isURLPrefixByte(content[start-1])) && (end == len(content) || !isURLSuffixByte(content[end])) {
			return true
		}
		search = start + 1
	}
	return false
}

func isURLPrefixByte(b byte) bool {
	return isURLSuffixByte(b) || b == '/'
}

func isURLSuffixByte(b byte) bool {
	return (b >= 'a' && b <= 'z') || (b >= 'A' && b <= 'Z') || (b >= '0' && b <= '9') ||
		b == '_' || b == '-' || b == '.' || b == '~' || b == '%' || b == '/'
}
