# 项目维护说明

## 目录结构

```text
Mossline/
├── cmd/                    # 可执行程序入口
│   ├── server/main.go
│   └── docs/main.go
├── internal/               # Go 应用内部代码
│   ├── app/                # 初始化、迁移模式、服务生命周期
│   ├── httpserver/         # 路由汇总、HTTP 配置、中间件、健康探针和审计
│   ├── httpx/              # 通用响应、分页和 JSON 绑定
│   ├── apidoc/             # Huma 适配、模型生成和文档导出
│   ├── config/             # 环境变量配置
│   ├── database/           # MySQL 连接、迁移和首次管理员初始化
│   ├── security/           # 密码安全规则
│   ├── auth/               # 登录、会话、角色权限和认证中间件
│   ├── user/               # 用户管理
│   ├── content/            # 文章、分类、标签、动态、友链和关于页
│   ├── attachment/         # 附件存储和内容引用
│   └── admin/              # 控制台统计
├── migrations/             # 按版本排列的 SQL 和内嵌入口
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

Go 按业务模块组织包，在模块内使用 `routes.go`、`handler.go`、`service.go`、`model.go` 和 `dto.go`。`model.go` 存放业务数据结构，`dto.go` 存放接口请求、查询和分页响应。内容模块包含多种资源，因此使用 `<资源>_routes.go`、`<资源>_handler.go` 和 `<资源>_service.go`，文件名即可显示资源和职责。

HTTP 处理函数负责绑定、身份读取、参数校验和响应；服务负责业务与数据库操作。现有服务直接使用 `database/sql`，数据库查询跟随对应业务服务维护。只有确实出现独立存储实现或复用需求时再引入仓储接口，避免为每个文件增加无实际作用的转发层。

`cmd/server/main.go` 仅加载配置和接收进程信号，调用 `app.Run`。`app` 初始化数据库并管理服务启停，`httpserver` 装配 HTTP 服务并汇总各模块路由。通用协议能力放在 `httpx`，业务模块不再为了分页和响应依赖认证包。`database` 分别用 `mysql.go`、`migrate.go` 和 `bootstrap.go` 表达连接、迁移和初始化职责。

前端由 `app` 组合功能。文章、动态、友链和关于页在各自的 `features/<功能>/` 下用 `site/` 与 `admin/` 区分公开展示和后台管理。仅用于一端的功能直接放在功能目录。首页可以复用文章卡片，文章列表转换和请求仍留在 `features/posts/site/`。跨功能组件放入 `shared/`，其中的代码不导入业务页面或应用入口。

测试与被测代码放在同目录，以 `.test.ts` 或 `_test.go` 命名。

## 常用阅读入口

| 任务 | 入口 |
| --- | --- |
| 启动与关闭服务 | `cmd/server/main.go` → `internal/app/app.go` |
| 全局中间件、静态文件、文档页面 | `internal/httpserver/server.go` |
| 路由汇总 | `internal/httpserver/routes.go` |
| 响应与分页协议 | `internal/httpx/` |
| 文章接口 | `internal/content/posts_routes.go` → `posts_handler.go` → `posts_service.go` |
| 上传与引用 | `internal/attachment/upload.go`、`references.go` |
| Huma 与 Gin 的调用边界 | `internal/apidoc/router.go` 及其测试 |
| 前端入口 | `frontend/src/main.tsx` |
| 公开站点路由和布局 | `frontend/src/app/site/` |
| 管理端路由和布局 | `frontend/src/app/admin/` |
| 管理端文章功能 | `frontend/src/features/posts/admin/` |
| 管理端共享表单 | `frontend/src/shared/resources/` |
| 公开站点文章功能 | `frontend/src/features/posts/site/` |

## 修改接口

1. 在所属模块的 `dto.go` 中修改请求和查询字段，在 `model.go` 中修改业务数据结构。部分更新字段标记 `required:"false"`；查询参数使用 `query` 标签。
2. 在所属资源的路由文件中修改路径、类型和文档描述。将每个配置字段放在独立一行，避免把处理函数、鉴权和类型声明挤在一起。
3. 在处理函数中绑定请求和返回统一响应，在服务中处理业务和数据库操作。
4. 注册需要鉴权的接口时，同时配置鉴权中间件与 `Protected`。`Protected` 只描述文档，实际权限由中间件执行。
5. 运行 `make docs` 更新 `docs/openapi.json` 和 `docs/openapi.yaml`，随后执行 Go 测试。路由覆盖测试会检查接口与文档是否一致。

Huma 使用官方 Gin 适配器注册接口，并提供默认 Stoplight Elements 文档页面。请求绑定、业务校验与响应仍由现有 Gin 处理函数完成；审计、鉴权的 `Next` 和 `Abort` 在 Gin 中间件链中执行。需要理解这个边界时，先阅读 `internal/apidoc/router.go` 及其测试。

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
