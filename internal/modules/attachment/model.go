package attachment

import (
	"time"

	"gorm.io/gorm"

	"mossline/internal/modules/user"
)

// AttachmentRecord 对应上传附件的文件信息与存储位置
type AttachmentRecord struct {
	ID             uint64         `gorm:"column:id;primaryKey;autoIncrement;not null;comment:附件 ID"`
	UserID         *uint64        `gorm:"column:user_id;index:idx_attachments_user_created,priority:1;comment:上传者 ID，关联 users.id"`
	OriginalName   string         `gorm:"column:original_name;size:255;not null;comment:附件显示名称，可重命名"`
	FileName       string         `gorm:"column:file_name;size:255;not null;comment:磁盘上的文件名"`
	StorageKey     string         `gorm:"column:storage_key;size:500;not null;uniqueIndex:uq_attachments_storage_key;comment:相对于附件存储目录的文件路径"`
	MIMEType       string         `gorm:"column:mime_type;size:127;not null;index:idx_attachments_mime_created,priority:1;comment:根据文件内容识别的 MIME 类型"`
	Size           uint64         `gorm:"column:size;not null;comment:文件大小，单位为字节"`
	URL            string         `gorm:"column:url;size:1000;not null;comment:附件访问地址，站内文件按引用内容的可见性控制访问"`
	ChecksumSHA256 *string        `gorm:"column:checksum_sha256;type:char(64) character set ascii collate ascii_bin;comment:文件内容的 SHA-256 校验值，以十六进制存储"`
	CreatedAt      time.Time      `gorm:"column:created_at;precision:6;not null;default:CURRENT_TIMESTAMP(6);index:idx_attachments_user_created,priority:2;index:idx_attachments_mime_created,priority:2;index:idx_attachments_deleted_created,priority:2;comment:上传时间"`
	DeletedAt      gorm.DeletedAt `gorm:"column:deleted_at;precision:6;index:idx_attachments_deleted_created,priority:1;comment:软删除时间，空值表示未删除"`

	Uploader *user.UserRecord `gorm:"foreignKey:UserID;references:ID;constraint:fk_attachments_user,OnDelete:SET NULL" json:"-"`
}

func (AttachmentRecord) TableName() string    { return "attachments" }
func (AttachmentRecord) TableComment() string { return "上传附件的文件信息与存储位置" }

// AttachmentRefRecord 对应附件与业务对象的引用关系
type AttachmentRefRecord struct {
	ID           uint64    `gorm:"column:id;primaryKey;autoIncrement;not null;comment:附件引用 ID"`
	AttachmentID uint64    `gorm:"column:attachment_id;not null;uniqueIndex:uq_attachment_refs_relation,priority:1;index:idx_attachment_refs_attachment;comment:附件 ID，关联 attachments.id"`
	OwnerType    string    `gorm:"column:owner_type;type:enum('post','moment','about','user','friend','site');not null;uniqueIndex:uq_attachment_refs_relation,priority:2;index:idx_attachment_refs_owner,priority:1;comment:引用对象类型，包括文章、动态、关于页、用户、友链和站点外观"`
	OwnerID      *uint64   `gorm:"column:owner_id;uniqueIndex:uq_attachment_refs_relation,priority:3;index:idx_attachment_refs_owner,priority:2;comment:引用对象 ID，与 owner_type 共同定位对象，空值表示尚未绑定"`
	RelationKey  string    `gorm:"column:relation_key;size:64;not null;default:'content';uniqueIndex:uq_attachment_refs_relation,priority:4;index:idx_attachment_refs_owner,priority:3;comment:附件关联键，content 表示内容引用，编辑时可使用临时关联键"`
	Title        *string   `gorm:"column:title;size:255;comment:引用对象的显示标题"`
	CreatedAt    time.Time `gorm:"column:created_at;precision:6;not null;default:CURRENT_TIMESTAMP(6);comment:引用建立时间"`

	Attachment *AttachmentRecord `gorm:"foreignKey:AttachmentID;references:ID;constraint:fk_attachment_refs_attachment,OnDelete:CASCADE" json:"-"`
}

func (AttachmentRefRecord) TableName() string    { return "attachment_refs" }
func (AttachmentRefRecord) TableComment() string { return "附件与业务对象的引用关系" }
