# Mossline

> Mossline 寓意“时间留下的痕迹，让时间冲淡往事”

基于 Go/Gin、MySQL 与 React / TypeScript 的内容管理系统，包含公开 Web 站点、Admin 管理端、本地附件存储、Bearer 会话认证和 OpenAPI 文档。

## 快速开始

需要 Docker Engine 和 Docker Compose v2.24 或更新版本：

```sh
cp .env.example .env # 按需修改数据库密码和初始管理员密码
mkdir -p data/uploads
sudo chown -R 10001:10001 data/uploads
make docker-up
```

Compose 会构建并启动 MySQL、API、Admin、Web，等待健康检查通过后返回；API 启动时由 goose 自动执行数据库迁移。配置见 `.env.example`，数据目录（`./data/mysql`、`./data/uploads`）、备份和旧变量迁移见 [Docker 说明](docs/docker.md)。

API 容器以 UID/GID `10001:10001` 运行，需要附件目录 `data/uploads` 对该用户可写；首次启动前未设置所有权导致上传返回 `500 附件操作失败` 时，重新执行 `sudo chown -R 10001:10001 data/uploads` 即可。

| 入口 | 默认地址 |
| --- | --- |
| 公开站点 | http://localhost:8080/ |
| 管理端 | http://localhost:8080/admin/ |
| 接口文档 | http://localhost:8080/docs |
| 健康检查 | http://localhost:8080/healthz |
| API 直连 | http://localhost:8081/ |
| 宿主机 MySQL | `:3307`（内网可访问，注意防火墙限制） |

常用命令：`make docker-ps`、`make docker-logs SERVICE=api`、`make docker-up SERVICE=api`、`make docker-migrate`、`make docker-down`。代码或 `.env` 变更后使用 `docker-up`；`docker-restart` 不会应用新配置。

站内 `/uploads/` 附件仅允许匿名访问已发布公开内容引用的文件，未公开附件需管理员或编辑者登录后预览；外部附件地址需自行控制访问。

## 本地开发

需要 Go 1.26+ 和 Node.js 24+：

```sh
cp .env.example .env
make docker-up SERVICE=mysql
npm --prefix web ci && npm --prefix admin ci
export ML_DATABASE_HOST=127.0.0.1
export ML_DATABASE_PORT=3307
make migrate && make server
# 另开终端运行前端
npm --prefix web run dev     # http://localhost:5173
npm --prefix admin run dev   # http://localhost:5174/admin/
```

Compose 容器内固定通过 `mysql:3306` 连接数据库；本地运行 API 时需通过环境变量设置 `ML_DATABASE_HOST=127.0.0.1` 和宿主机映射端口 `ML_DATABASE_PORT`（默认 `3307`）。API 默认位于 `http://localhost:8081`，文档位于 `/docs`，OpenAPI 位于 `/openapi.json` 和 `/openapi.yaml`。

## 前端设计系统

`web/` 与 `admin/` 的界面基于 [Astryx](https://astryx.atmeta.com/docs/getting-started) 设计系统，均使用 `Theme`、`LinkProvider` 与 `InternationalizationProvider`（简体中文）。两端的 `src/theme/mossline.ts` 都扩展 Matcha 主题，复用 `frontend/brand.ts` 中的浅色与深色配色、字号、间距和控件样式。公开站点单独设置标题字体，管理端单独设置表单和导航样式。

修改共享主题后，在仓库根目录依次执行以下命令，提交两端重新生成的主题文件。仅修改一端的主题定义时，在该端目录运行对应的构建命令即可。

```sh
cd admin && npx astryx theme build src/theme/mossline.ts
cd ../web && npx astryx theme build src/theme/mossline.ts
```

管理员在「外观设置」中修改首页标题即可更改站名，无需重新构建。公开站点的页头和首页、管理端的登录页和导航，以及两端的浏览器标签页都会使用该站名。

前端本地开发默认将 `/api`、`/uploads` 代理到 `http://localhost:8081`；如果 API 映射在其他端口，可设置 `ML_DEV_API_TARGET=http://127.0.0.1:8083` 后启动 `npm run dev`。提交前可运行 `npx astryx doctor --built dist` 检查设计系统接入情况。

## 文档、迁移与测试

- 接口使用 Huma v2 注册并生成 OpenAPI 3.1；`make docs` 更新 `docs/openapi.json` 和 `docs/openapi.yaml`。
- 迁移 SQL 位于 `migrations/`，新增文件按 `00002_xxx.sql` 递增命名并包含 `-- +goose Up`；`make migrate` 可单独执行。
- 后端测试：`go test ./cmd/... ./internal/... ./migrations/...`；格式化检查：`make format-check`。
- 前端检查：`npm --prefix web run lint && npm --prefix web run test && npm --prefix web run build`，Admin 运行对应的 `typecheck`、`lint`、`test`、`build`。
- 冒烟测试：设置 `ML_SMOKE_API_URL`、`ML_SMOKE_ADMIN_USERNAME`、`ML_SMOKE_ADMIN_PASSWORD` 后执行 `bash scripts/smoke.sh`。

## 项目结构

- `cmd/`：API 服务与文档导出入口
- `internal/`：应用生命周期、HTTP 基础设施及业务模块
- `migrations/`：goose 数据库迁移 SQL
- `web/`、`admin/`：公开站点与管理端前端
- `frontend/` 存放两端共享的主题、样式和外观逻辑
- `docs/`：部署、维护说明及生成的 OpenAPI 文档
- `scripts/`：验证脚本

更多说明见 [Docker 部署与配置](docs/docker.md)、[开发与维护说明](docs/maintenance.md) 和 [接口概要](docs/api.md)。
