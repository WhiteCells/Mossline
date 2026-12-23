# 项目维护说明

## 目录结构

```text
Mossline/
├── cmd/                    # 可执行程序入口
│   ├── server/main.go
│   └── docs/main.go
├── internal/
│   ├── app/                # 应用生命周期、依赖装配、HTTP 服务和路由
│   ├── platform/           # 通用技术能力
│   │   ├── apidoc/         # Huma 适配、模型生成和文档导出
│   │   ├── apperr/         # 跨模块错误类别
│   │   ├── config/         # 环境变量配置
│   │   ├── database/       # GORM 连接、迁移、注释同步和分页查询
│   │   ├── httpx/          # 响应、分页和请求绑定
│   │   ├── input/          # ID 与日期解析
│   │   ├── middleware/     # CORS、安全响应头和异常恢复
│   │   └── security/       # 密码规则
│   └── modules/            # 业务模块
│       ├── attachment/     # 附件存储、访问与引用
│       ├── audit/          # 操作记录写入和查询
│       ├── auth/           # 登录、会话和角色权限
│       ├── blog/           # 固定链接、查询规则和文章标签关联
│       │   ├── category/   # 分类与层级
│       │   ├── post/       # 文章、发布与关联
│       │   └── tag/        # 标签
│       ├── dashboard/      # 控制台统计
│       ├── friend/         # 友链
│       ├── moment/         # 动态
│       ├── site/           # 关于页和站点外观
│       └── user/           # 用户管理与首个管理员初始化
├── frontend/               # 公开站点与管理端的 React 前端
├── docs/                   # 维护说明、接口说明和 OpenAPI 导出
│   └── reference/          # 历史需求和状态记录
└── scripts/                # 开发与验证脚本
```

`frontend/` 使用 React、TypeScript 和 Vite。公开站点与管理端共用 `index.html`、`src/main.tsx`、依赖锁文件和构建配置。

```text
frontend/src/
├── main.tsx                # 挂载 React 应用及全局 Provider
├── app/                    # 路由、布局和专用样式
│   ├── site/               # 公开站点 /
│   └── admin/              # 管理端 /admin/
├── features/               # 按业务功能归组的页面、专用组件和请求
│   ├── posts/
│   │   ├── site/           # 文章列表、搜索和详情
│   │   └── admin/          # 文章管理和编辑
│   ├── appearance/         # 外观配置解析与设置
│   ├── home/               # 公开站点首页
│   ├── dashboard/          # 管理端控制台
│   └── ...
├── theme/                  # 共享主题定义、主题切换和各端的主题文件
├── styles/                 # 基础样式、动效、Markdown 排版和首页样式
└── shared/                 # 多个功能共用的代码
    ├── api/
    │   ├── site/           # 匿名读取公开数据
    │   └── admin/          # 鉴权请求、接口路径和查询缓存
    ├── hooks/              # 通用请求、分页和防抖 Hook
    ├── ui/                 # 基础展示、表格、弹窗和状态组件
    ├── markdown/           # 正文和编辑预览共用的代码块与图表渲染
    ├── editor/             # Markdown 编辑器（管理端）
    ├── resources/          # 列表查询、分页、选择和通用表单流程（管理端）
    ├── content/            # 文章和动态的通用列表流程（管理端）
    └── utils/              # 日期和数据转换等工具
```

## 文件职责与依赖

Go 后端以一个服务运行。`cmd/server/main.go` 加载配置和接收进程信号，调用 `app.Run` 完成数据库迁移、站点默认数据和首个管理员初始化，以及服务启停。`app.RegisterRoutes` 为模块创建服务、注入依赖并注册路由，`cmd/docs` 复用同一入口离线导出 OpenAPI。构造服务和注册路由时不执行数据库查询。

- `platform` 提供与业务无关的技术能力，不导入 `app` 或 `modules`。模块间可以单向调用，跨模块的流程由 `app` 组装。
- 业务模块的 `routes.go` 声明路径、鉴权和文档。`handler.go` 负责绑定请求、读取身份和返回响应。`service.go` 负责业务规则和事务，复杂查询和持久化操作放在同包的 `repository.go`。通过 `db.WithContext(ctx)` 执行 GORM 查询，在 `Transaction` 回调中传递同一个 `*gorm.DB`。
- 模块在 `model.go` 定义对应数据库表的 GORM 模型，在 `view.go` 定义返回给客户端的结构，在 `dto.go` 声明输入和筛选项。`httpx.ListParams` 只提供分页、搜索和排序。`Admin` 等内部字段由服务端根据身份决定。
- `blog/post` 和 `moment` 各自实现 `PublishDue`。`app` 注入同一个回调，读取文章或动态时按同一截止时间依次发布到期文章和动态。控制台的近期文章也走这条路径。
- 文章、动态、关于页和外观保存时将当前事务传给 `attachment.SyncReferences`。删除文章或动态时由 `attachment.ClearReferences` 清除引用，提交和回滚都由发起写入的业务模块负责。

前端由 `app` 组合功能。文章、动态、友链和关于页在各自的 `features/<功能>/` 下用 `site/` 与 `admin/` 区分公开展示和后台管理。仅用于一端的功能直接放在功能目录。首页可以复用文章卡片，文章列表转换和请求仍留在 `features/posts/site/`。跨功能组件放入 `shared/`，其中的代码不导入业务页面或应用入口。

测试与被测代码放在同目录，以 `.test.ts` 或 `_test.go` 命名。

## 常用阅读入口

| 任务 | 入口 |
| --- | --- |
| 启动与关闭服务 | `cmd/server/main.go` → `internal/app/app.go` |
| 持久化模型注册与迁移 | `internal/app/models.go` → `internal/platform/database/migrate.go`、`comments.go` |
| 全局中间件、文档页面 | `internal/app/server.go` |
| 依赖、路由和静态附件装配 | `internal/app/routes.go` |
| 响应与分页协议 | `internal/platform/httpx/` |
| 文章接口 | `internal/modules/blog/post/routes.go` → `handler.go` → `service.go` → `repository.go` |
| 上传与引用 | `internal/modules/attachment/upload.go`、`references.go` |
| Huma 与 Gin 的调用边界 | `internal/platform/apidoc/router.go` 及其测试 |
| 前端入口 | `frontend/src/main.tsx` |
| 公开站点路由和布局 | `frontend/src/app/site/` |
| 管理端路由和布局 | `frontend/src/app/admin/` |
| 管理端文章功能 | `frontend/src/features/posts/admin/` |
| 管理端共享表单 | `frontend/src/shared/resources/` |
| 公开站点文章功能 | `frontend/src/features/posts/site/` |

## 修改数据库

各模块的 `model.go` 定义 MySQL 表结构。API 启动和 `make migrate` 走相同的初始化流程。多个实例同时启动时，MySQL 命名锁让它们依次迁移和初始化默认数据。使用 Docker 时，先运行 `make docker-build SERVICE=api`，再运行 `make docker-migrate`。升级前请[备份数据库](docker.md#备份与恢复)，已有数据库可直接升级，旧版迁移记录保留在原库中。

- 新建表时，在所属模块定义模型，实现 `TableName()` 和 `TableComment()`，并在 `internal/app/models.go` 注册。按需更新 `internal/app` 下的模型测试。
- 在字段的 GORM 标签中定义类型、默认值、索引和检查约束，通过关联字段的 `foreignKey` 和 `constraint` 定义外键及删除规则。GORM 的 `AutoMigrate` 按依赖顺序创建缺失的表，补齐缺失的列、索引和约束。
- 迁移会保留已有列的定义及同名索引和约束。修改这些定义、重命名、删除或转换历史数据时，需为已有库单独设计并验证变更步骤。仅修改模型中的列名会新增一列，旧数据仍在原列。
- 编辑 `TableComment()` 或字段的 `gorm:"...;comment:中文说明"` 即可更新注释。应用只同步存在差异的注释。MySQL 修改字段注释时必须重述列定义，应用会先核对类型、可空性、默认值和时间更新规则，若不一致则停止并报告对应表和字段。
- `site.BootstrapDefaults` 补齐缺失的关于页和站点外观记录，保留已有内容。`user.BootstrapAdmin` 在配置齐全且没有未删除用户时创建首个管理员。
- 使用 `gorm.DeletedAt` 的模型默认排除软删除记录。手写联表查询时需要根据业务范围显式处理关联表的删除状态。更新时通过 `Select` 或 `map[string]any` 指定字段，确保 `false`、零值、空字符串和 `NULL` 能按请求写入。

## 修改接口

1. 在所属模块的 `dto.go` 中修改请求和查询字段，在 `view.go` 中修改返回结构。部分更新字段标记 `required:"false"`，查询参数使用 `query` 标签。
2. 在所属资源的路由文件中修改路径、类型和文档描述。将每个配置字段放在独立一行，避免把处理函数、鉴权和类型声明挤在一起。
3. 在处理函数中绑定请求和返回统一响应，在服务中处理业务和数据库操作。
4. 选择 `auth.Guards` 中的鉴权中间件，并用 `Protected` 或 `OptionalAuth` 声明文档权限。可选登录接口允许匿名访问，携带令牌时仍要校验会话。
5. 运行 `make docs` 更新 `docs/openapi.json` 和 `docs/openapi.yaml`，随后执行 Go 测试。模型名含 Go 包路径，移动包后也需重新生成。路由测试会检查接口、查询参数、请求体和文档是否一致。

Huma 使用官方 Gin 适配器注册接口，并提供默认 Stoplight Elements 文档页面。请求绑定与 HTTP 响应由各业务模块的 Gin 处理函数完成，业务规则由服务层维护。审计和鉴权在 Gin 中间件链中执行。需要理解 Huma 与 Gin 的调用边界时，先阅读 `internal/platform/apidoc/router.go` 及其测试。

## 修改前端

在仓库根目录运行 `npm --prefix frontend ci` 安装依赖，再运行 `make dev`。同一个开发服务器提供 `http://localhost:5173/` 和 `http://localhost:5173/admin/`。运行 `npm --prefix frontend run build` 生成 `frontend/dist/`，由 Compose 的 `web` 服务统一提供。直接访问或刷新任一前端路由时，服务器都应返回同一份 `index.html`。

页面负责组织数据和布局，将重复卡片、表单字段等拆成有具体职责的组件。将日期、图片筛选等计算放在 JSX 外，避免在 `map` 中堆叠计算和多层条件。通用组件优先使用已有组件；只有存在实际重复时再抽取共享逻辑。

公开站点通过 `src/shared/api/site/` 匿名读取数据。HTTP 客户端返回 `unknown`，由功能目录的解析函数校验。文章、友链和动态类型放在各自功能目录，请求状态定义在 `src/shared/hooks/resource.ts`。`useAsyncResource` 在切换资源、重试和卸载时取消旧请求。解析函数和查询对象需保持稳定引用，避免重复请求。

管理端使用 `src/shared/api/admin/` 的客户端处理会话令牌和鉴权失败，使用 TanStack Query 缓存查询。管理接口路径集中在该目录的 `paths.ts`，不要在类型文件或客户端实现中重复定义。

Vite 通过 `src/theme/themeHead.ts` 注入脚本，在应用启动前读取当前区域的配色偏好，未设置时跟随系统。`src/theme/themeMode.ts` 沿用首屏配色并保存用户切换的模式。修改 `src/theme/brand.ts`、`src/theme/site/mossline.ts` 或 `src/theme/admin/mossline.ts` 后，在 `frontend/` 运行 `npm run theme:build` 并提交生成文件。

`src/styles/` 存放公开页面和管理端预览共用的样式。各端的布局、通用组件和业务样式跟随所属组件，编辑器内部样式保留在 `src/shared/editor/`。`src/shared/markdown/MarkdownPre.tsx` 识别 Mermaid 围栏代码块，同目录的 `mermaid.ts` 按需加载本地绘图模块并生成独立的 SVG 图片。

`src/features/appearance/appearance.ts` 统一处理站名、简介和背景图选择。公开站点首次读取外观失败时使用默认配置，页面重新获得焦点时再次读取，刷新失败时保留上次成功的配置。

TypeScript 开启严格模式、索引访问检查、未使用代码检查和 `verbatimModuleSyntax`，`build` 会先执行类型检查。类型使用 `import type` 导入，ESLint 检查类型导入并禁止非空断言。前端共用一份 Prettier 配置，运行 `make format` 应用格式。

## 注释规范

方法和函数的说明注释使用中文，结尾不加中文句号 `。`。Go 方法注释以方法名开头，方便在编辑器和文档中定位。保留 `go:embed`、ESLint 和类型引用等工具指令的原始语法。

优先说明权限边界、输入约定、状态转换、事务范围、副作用和失败行为，避免只复述方法名。简单转发方法和纯展示组件无需机械添加注释。修改行为时同步更新注释，尤其注意区分服务层约束和 HTTP 层校验。

## 验证

```sh
make format-check
make lint
make test
npm --prefix frontend run build
```

`make test` 同时运行 Go 和前端测试。只运行前端测试可用 `npm --prefix frontend test`。前端测试使用 Node.js 24 的原生 TypeScript 支持，请使用 Node.js 24 或更新版本。

以上测试不需要 MySQL。数据库或跨模块业务行为变更还应在本地完整环境中运行 `make smoke`；所需环境变量和清理行为见 `README.md`。

`docs/openapi.json` 和 `docs/openapi.yaml` 是导出文件，不要手动编辑。`docs/maintenance.md` 是人工维护的说明，不会被 `make docs` 覆盖。服务的 `/docs`、`/openapi.json` 和 `/openapi.yaml` 从当前注册的接口生成，不读取导出文件。
