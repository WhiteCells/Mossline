# Mossline Admin

独立的 React + TypeScript 管理端，开发地址为 `http://localhost:5174/admin/`。

## 本地运行

```bash
npm install
npm run dev
```

开发服务器会将 `/api` 代理到 `http://localhost:8081`。生产构建：

```bash
npm run typecheck
npm run lint
npm run build
```

管理端的文章“前台查看”在本地开发时默认打开
`http://localhost:5173`。如果 Web 端使用其他地址，可设置
`VITE_PUBLIC_SITE_URL`；生产环境未设置时默认使用当前站点同源地址。

产物位于 `admin/dist`，Vite base 为 `/admin/`。生产服务器需要配置：

- `/admin/assets/*` 读取 `admin/dist/assets/*`；
- `/admin/*` history fallback 到 `admin/dist/index.html`；
- `/api/*` 反向代理到 Go 服务；
- `/` 继续使用现有博客前端。

项目已提供 Docker 配置，从根目录运行 `make docker-up` 后访问 `http://localhost:8080/admin/`。管理端由独立容器提供静态文件，经 Web 统一入口代理；单独更新可运行 `make docker-up SERVICE=admin`。详情见 [Docker 维护说明](../docs/docker.md)。

## 在 Markdown 中插入图表

文章、动态和关于页的编辑器都提供「Mermaid 图表」按钮。选中已有图表源码后点击即可添加围栏。未选中文字时，按钮会插入一张可直接预览的流程图。也可以手动输入以下内容。

````markdown
```mermaid
flowchart LR
  A[起草] --> B[校对] --> C[发布]
```
````

点击预览或正文中的图表可放大查看。图表在浏览器本地绘制，保存时仍使用原始 Markdown。

## API 契约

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

## 源码组织

`src/app` 负责路由、布局和样式，`src/features` 按功能组织页面，`src/shared` 放置跨功能组件、HTTP 客户端、接口路径和工具。测试与代码同目录，执行 `npm run test`。目录约定见 [项目维护说明](../docs/maintenance.md)。

`src/shared/ui` 使用 Astryx 封装按钮、弹窗、表格、分页和列头筛选。`src/theme/mossline.ts` 扩展 Matcha 主题，修改后在 `admin/` 运行 `npx astryx theme build src/theme/mossline.ts`。两端共用 `../frontend/` 中的样式和外观逻辑，修改共享主题 `brand.ts` 后需[重新生成两端的主题文件](../README.md#前端设计系统)。
