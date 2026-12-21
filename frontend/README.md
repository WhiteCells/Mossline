# Mossline 前端

公开站点和管理端共用一个 React 应用、一个 Vite 开发服务器和一份构建产物。需要 Node.js 24 或更高版本。

## 本地开发

在 `frontend/` 下执行以下命令。

```sh
npm ci
npm run dev
```

访问 <http://localhost:5173/> 打开公开站点，访问 <http://localhost:5173/admin/> 进入管理端。开发服务器默认把 `/api` 和 `/uploads` 代理到 `http://localhost:8081`，可通过 `ML_DEV_API_TARGET` 指定其他地址。

管理端的「查看站点」和文章「前台查看」默认使用同源地址。公开站点部署在其他域名时，可在 `frontend/.env.local` 设置 `VITE_PUBLIC_SITE_URL`。

## 检查与部署

```sh
npm run typecheck
npm run lint
npm test
npm run build
npx astryx doctor --built dist
```

部署 `dist/` 全部内容，保留 `/assets/` 和 `/admin/` 下的静态文件。页面路由（包括 `/admin/` 和管理端深链接）统一回退到 `/index.html`，`/api` 和 `/uploads` 仍由 Go 服务处理。使用 Docker 时，在仓库根目录运行 `make docker-up SERVICE=web` 即可更新整个前端。详见 [Docker 维护说明](../docs/docker.md)。

## 源码组织

`src/main.tsx` 挂载 React 和路由。跨区域跳转使用普通链接，进入页面时按路径加载 `src/app/site/` 或 `src/app/admin/` 的布局、路由和样式。管理端以 `/admin` 为路由基址，登录、权限检查和查询缓存只在管理端初始化。

`src/features/` 按功能归组，公开展示与管理页面分别放在对应功能下的 `site/` 和 `admin/`。跨功能组件与工具位于 `src/shared/`，基础样式和主题分别位于 `src/styles/` 和 `src/theme/`。测试与源码同目录。详情见 [项目维护说明](../docs/maintenance.md#修改前端)。

## 在 Markdown 中插入图表

文章、动态和关于页的编辑器都提供「Mermaid 图表」按钮。选中已有图表源码后点击即可添加围栏。未选中文字时，按钮会插入一张可直接预览的流程图。也可以手动输入以下内容。

````markdown
```mermaid
flowchart LR
  A[起草] --> B[校对] --> C[发布]
```
````

点击预览或正文中的图表可放大查看。图表在浏览器本地绘制，保存时仍使用原始 Markdown。

## 管理端 API 契约

管理端不提供演示数据。接口不可用时页面会展示错误，`/admin/api-status` 可探测主要接口。

- 统一响应：`{ "code": 200, "data": ..., "msg": "" }`；也兼容直接返回 JSON 数据。
- 登录：`POST /api/login`，返回 `{ token, user? }`。
- 当前用户：`GET /api/me`。如果登录响应不包含 user，该接口是完成登录所必需的。
- Token：当前通过 `Authorization: Bearer ...` 发送，并仅存放于 `sessionStorage`。
- 列表查询：`page`、`size`、`search`、`status`、`sort`、`order`。
- 字段错误：建议返回 `errors`、`fieldErrors` 或 `field_errors`，字段值为字符串数组。
- 附件上传：`POST /api/attachment` multipart，字段包括 `file`、`filename`、`relation_type`、`relation_id` 或 `relation_key`。
- 控制台通过 `GET /api/dashboard` 获取统计数据，按 `storage.used` 返回的字节数显示附件用量。未配置配额时仅显示已用空间。请求失败时页面提示错误并提供重试。
- 「外观设置」与登录页、导航和浏览器标签页共用 `GET /api/site/appearance` 的查询缓存。管理员保存首页标题后，管理端立即更新站名，已打开的公开站点在重新获得焦点时刷新。编辑者只读。读取失败时，设置页提供重试，避免误将默认值保存为站点配置。

接口状态及后续增强项见 [接口状态记录](../docs/reference/admin-api-status.md)。
