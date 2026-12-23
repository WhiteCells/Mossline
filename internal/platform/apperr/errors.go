// apperr 定义多个模块共同使用的错误类别，业务层无需依赖 HTTP 框架
package apperr

import "errors"

var (
	ErrNotFound   = errors.New("resource not found")
	ErrConflict   = errors.New("resource conflict")
	ErrInvalid    = errors.New("invalid input")
	ErrReferenced = errors.New("resource is referenced")
)
