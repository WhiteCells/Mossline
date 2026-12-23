# Mossline

> Mossline 寓意“时间留下的痕迹，让时间冲淡往事”

基于 Go/Gin、GORM、MySQL 与 React / TypeScript 的内容管理系统，包含公开 Web 站点、Admin 管理端、本地附件存储、Bearer 会话认证和 OpenAPI 文档。

## 快速开始

需要 Docker Engine 和 Docker Compose v2.24 或更新版本：

```sh
cp .env.example .env # 按需修改数据库密码和初始管理员密码
mkdir -p data/uploads
sudo chown -R 10001:10001 data/uploads
make docker-up
```

Compose 启动 `mysql`、`api` 和 `web` 三个服务，等待健康检查通过后返回。`web` 在同一端口提供公开站点和管理端，可通过 `ML_WEB_HOST_PORT` 调整宿主机端口。API 启动时按 GORM 模型建表、补齐缺失的结构、同步中文注释并初始化默认数据。配置见 `.env.example`，数据目录（`./data/mysql`、`./data/uploads`）、备份和旧变量迁移见 [Docker 说明](docs/docker.md)。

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
npm --prefix frontend ci
export ML_DATABASE_HOST=127.0.0.1
export ML_DATABASE_PORT=3307
make server
# 另开终端，在仓库根目录运行
make dev
```

`make dev` 等同于 `npm --prefix frontend run dev`。启动后，公开站点位于 <http://localhost:5173/>，管理端位于 <http://localhost:5173/admin/>。开发服务器默认将 `/api` 和 `/uploads` 代理到 `http://localhost:8081`。若 API 使用其他端口，可运行 `ML_DEV_API_TARGET=http://127.0.0.1:8083 make dev`。

Compose 容器内固定通过 `mysql:3306` 连接数据库；本地运行 API 时需通过环境变量设置 `ML_DATABASE_HOST=127.0.0.1` 和宿主机映射端口 `ML_DATABASE_PORT`（默认 `3307`）。API 默认位于 `http://localhost:8081`，文档位于 `/docs`，OpenAPI 位于 `/openapi.json` 和 `/openapi.yaml`。

## 前端设计系统

前端使用 [Astryx](https://astryx.atmeta.com/docs/getting-started) 设计系统，基于 Matcha 扩展主题。`frontend/src/theme/brand.ts` 定义共享配色、字号、间距和控件样式。同目录下的 `site/mossline.ts` 设置公开站点的标题字体，`admin/mossline.ts` 设置管理端的表单和导航样式。

修改主题定义后，在仓库根目录运行以下命令，并提交重新生成的主题文件。

```sh
npm --prefix frontend run theme:build
```

管理员在「外观设置」中修改首页标题即可更改站名，无需重新构建。公开站点的页头和首页、管理端的登录页和导航，以及两端的浏览器标签页都会使用该站名。

前端构建完成后，在 `frontend/` 目录运行 `npx astryx doctor --built dist` 检查设计系统接入情况。

## 文档、迁移与测试

- 接口使用 Huma v2 注册并生成 OpenAPI 3.1；`make docs` 更新 `docs/openapi.json` 和 `docs/openapi.yaml`。
- 各模块在 `model.go` 定义 GORM 模型和注释。启动 API 会自动迁移，也可用 `make migrate` 独立执行，Docker 环境使用 `make docker-migrate`。
- `AutoMigrate` 自动补齐表、列、索引和约束。修改已有列定义、重命名、删除或转换数据需要单独处理，详见[数据库维护说明](docs/maintenance.md#修改数据库)。
- 运行 `make test` 执行 Go 和前端测试，`make format-check` 检查格式，`make lint` 检查前端类型和代码规范。
- 运行 `npm --prefix frontend run build` 一次构建公开站点和管理端，产物位于 `frontend/dist/`。
- 冒烟测试：设置 `ML_SMOKE_API_URL`、`ML_SMOKE_ADMIN_USERNAME`、`ML_SMOKE_ADMIN_PASSWORD` 后执行 `bash scripts/smoke.sh`。

## 项目结构

- `cmd/`：API 服务与文档导出入口
- `internal/app/`：应用生命周期、依赖装配及 HTTP 入口
- `internal/platform/`：配置、数据库、HTTP 协议、OpenAPI 和安全基础设施
- `internal/modules/`：按认证、文章、动态、友链、站点、附件、用户等领域组织的后端业务模块
- [`frontend/`](frontend/README.md) 包含公开站点、管理端及共享组件
- `docs/`：部署、维护说明及生成的 OpenAPI 文档
- `scripts/`：验证脚本

更多说明见 [Docker 部署与配置](docs/docker.md)、[开发与维护说明](docs/maintenance.md) 和 [接口概要](docs/api.md)。
