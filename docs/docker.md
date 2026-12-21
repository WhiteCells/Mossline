# Docker 维护说明

## 服务与配置

`compose.yaml` 管理 `mysql`、`api` 和 `web`。API 等待 MySQL 的应用账号查询成功后启动，Web 等待 API 健康后启动。Web 同时提供公开站点 `/` 和管理端 `/admin/`，并将接口、附件和文档请求代理到 API。

`docker/api.Dockerfile` 使用与 `go.mod` 一致的 Go 工具链编译，运行镜像只包含程序、证书和时区数据。`docker/frontend.Dockerfile` 先复制 `frontend/` 下的依赖清单和锁文件，运行 `npm ci`，再复制源码并构建一次。Nginx 直接提供 `frontend/dist/` 的内容。更新任一前端页面后，运行 `make docker-up SERVICE=web` 即可。

Web 使用 Docker 内置 DNS 动态解析上游，单独更新 API 后无需重启 Web。公开站点和管理端的页面路由都回退到 `/index.html`，HTML 每次重新验证。管理端响应还包含 `X-Robots-Tag: noindex, nofollow`。带哈希的构建资源统一从 `/assets/` 加载，长期缓存，文件缺失时返回 404。

从旧版升级时，Compose 可能将原 `admin` 容器标记为孤立容器。先更新 `web` 并验证两个入口，确认旧容器已停用后再按需清理。原来指定 `SERVICE=admin` 的部署命令改用 `SERVICE=web`。

API 构建默认使用 `docker/api.Dockerfile` 中的 `GOPROXY` 参数（官方 Go 模块代理）；网络无法访问 `proxy.golang.org` 时，可在 `.env` 设置 `MOSSLINE_DOCKER_GO_PROXY=https://goproxy.cn,direct` 后重新构建，或修改该文件中的 `ARG GOPROXY`。

Compose 自动读取项目根目录的 `.env`，只将显式列出的运行参数注入 API，数据库密码仅交给 MySQL。`ML_STORAGE_LOCAL_DIR` 固定为容器内的 `/app/data/uploads`。默认代理本地附件路径 `/uploads/`；若修改 `ML_STORAGE_PUBLIC_URL` 为其他本地路径，需要同步修改 Web 的 Nginx 代理规则。站内附件会校验引用内容的发布状态：仅已发布公开文章、公开动态、已发布关于页和站点外观引用的附件允许匿名访问，未公开附件需管理员或编辑者登录后预览；使用外部 HTTP(S) 附件 URL 时，应自行提供文件服务和访问控制。

`ML_DATABASE_USERNAME` 必须是普通应用账号（默认 `mossline`），不能设为 `root`。官方 MySQL 镜像通过 `MYSQL_USER` 创建普通账号，传入 `root` 会在初始化前直接退出；Compose 将 `ML_DATABASE_PASSWORD` 同时映射为 `MYSQL_ROOT_PASSWORD` 用于首次初始化。遇到 MySQL unhealthy 时先运行 `docker compose logs --tail=100 mysql` 查看实际错误。

`make docker-up` 失败后会自动打印容器状态及 MySQL、API 最近的日志；也可随时执行 `make docker-diagnose` 获取这些信息。`unhealthy` 只是健康检查的结果，具体原因需要结合日志判断；不要通过删除数据目录来尝试修复。

终端中已导出的环境变量优先于 `.env`。即使文件已改为 `ML_DATABASE_USERNAME=mossline`，此前通过 `export` 或 dotenv 加载的 `ML_DATABASE_USERNAME=root` 仍可能覆盖它。在启动终端执行 `unset ML_DATABASE_USERNAME` 后重新运行 `make docker-up`。管理命令会先检查有效账号，发现 `root` 时直接报错，避免等到容器健康检查失败。已有数据库目录不会根据新的环境变量重置账号或密码。

服务变为 unhealthy 后 Docker 不会仅因健康检查失败而重启它；`restart: unless-stopped` 负责进程退出后的恢复。可通过 `make docker-ps` 和 `make docker-logs SERVICE=api` 排查。Compose 的依赖检查用于启动顺序，不会持续级联停止其他容器。

## 环境变量命名与容器映射

应用在宿主机和容器中统一读取 `ML_*`；`.env.example` 提供中文注释，Go 程序不会自行读取 `.env`。

`ML_DATABASE_TIMEZONE` 默认为 `UTC`，使用 IANA 时区名称（如 `Asia/Shanghai`），会同时设置 MySQL 容器 `TZ`、MySQL 会话时区和 API 连接解析时区。已有数据切换时区前需先转换历史时间值。

| 变量组 | 用途 |
| --- | --- |
| `ML_ENV` | 运行环境，可选 development、test、production |
| `ML_DATABASE_*` | 数据库连接、完整 DSN、字符集、时区、连接池 |
| `ML_BOOTSTRAP_ADMIN_*` | 没有用户时创建首个管理员 |
| `ML_AUTH_*` | 会话时长 |
| `ML_STORAGE_*` | 附件目录、公开路径、大小限制、MIME 类型 |
| `ML_CORS_*` | 跨域来源与凭据设置 |
| `ML_SMOKE_*` | 冒烟脚本的 API 地址与管理员凭据，不传入应用容器 |

| 项目配置 | 容器内的变量或行为 |
| --- | --- |
| `ML_DATABASE_NAME` | MySQL 的 `MYSQL_DATABASE`，API 使用同名项目变量 |
| `ML_DATABASE_USERNAME` | MySQL 的 `MYSQL_USER`，API 使用同名项目变量 |
| `ML_DATABASE_PASSWORD` | MySQL 的 `MYSQL_PASSWORD`，API 使用同名项目变量 |

Compose 中 API 固定监听 `:8081`，容器网络内固定通过服务名 `mysql:3306` 连接 MySQL，`ML_DATABASE_HOST`、`ML_DATABASE_PORT` 和 `ML_DATABASE_DSN` 不通过 `.env` 注入；附件目录固定为 `/app/data/uploads`。MySQL 映射宿主机端口供内网访问，请通过防火墙限制来源。本地直接运行 Go 时，通过环境变量设置 `ML_DATABASE_HOST=127.0.0.1` 和 `ML_DATABASE_PORT`（默认映射 `3307`，如有修改则使用 `.env` 中的 `ML_MYSQL_HOST_PORT`）。

HTTP 读写与优雅关闭超时使用代码固定默认值（15s/30s/10s），且不信任反向代理转发的客户端 IP。

API 与 Web 的宿主机端口只监听 `127.0.0.1`。宿主机端口默认分别为 MySQL `3307`、API `8081`、Web `8080`，可通过 `.env` 中的 `ML_MYSQL_HOST_PORT`、`ML_API_HOST_PORT`、`ML_WEB_HOST_PORT` 修改，避免与其他服务冲突。

### 从旧名称迁移

旧变量名不再读取。已有 `.env` 需保留原值，仅更新名称；不要直接覆盖数据库密码和管理员凭据。

| 旧名称 | 新名称 |
| --- | --- |
| `APP_ENV` | `ML_ENV` |
| `DATABASE_URL` | `ML_DATABASE_DSN` |
| `DB_HOST` | `ML_DATABASE_HOST` |
| `DB_PORT` | `ML_DATABASE_PORT` |
| `DB_NAME` | `ML_DATABASE_NAME` |
| `DB_USER` | `ML_DATABASE_USERNAME` |
| `DB_PASSWORD` | `ML_DATABASE_PASSWORD` |
| `DB_CHARSET` | `ML_DATABASE_CHARSET` |
| `DB_TIMEZONE` | `ML_DATABASE_TIMEZONE` |
| `DB_MAX_OPEN_CONNS` | `ML_DATABASE_MAX_OPEN_CONNS` |
| `DB_MAX_IDLE_CONNS` | `ML_DATABASE_MAX_IDLE_CONNS` |
| `DB_CONN_MAX_LIFETIME` | `ML_DATABASE_CONN_MAX_LIFETIME` |
| `DB_CONN_MAX_IDLE_TIME` | `ML_DATABASE_CONN_MAX_IDLE_TIME` |
| `AUTH_SESSION_TTL` | `ML_AUTH_SESSION_TTL` |
| `BOOTSTRAP_ADMIN_USERNAME` | `ML_BOOTSTRAP_ADMIN_USERNAME` |
| `BOOTSTRAP_ADMIN_PASSWORD` | `ML_BOOTSTRAP_ADMIN_PASSWORD` |
| `BOOTSTRAP_ADMIN_EMAIL` | `ML_BOOTSTRAP_ADMIN_EMAIL` |
| `UPLOAD_DIR` | `ML_STORAGE_LOCAL_DIR` |
| `UPLOAD_PUBLIC_URL` | `ML_STORAGE_PUBLIC_URL` |
| `UPLOAD_MAX_BYTES` | `ML_STORAGE_MAX_UPLOAD_BYTES` |
| `UPLOAD_ALLOWED_MIME_TYPES` | `ML_STORAGE_ALLOWED_MIME_TYPES` |
| `CORS_ALLOWED_ORIGINS` | `ML_CORS_ALLOWED_ORIGINS` |
| `CORS_ALLOW_CREDENTIALS` | `ML_CORS_ALLOW_CREDENTIALS` |
| `MOSSLINE_API_URL` | `ML_SMOKE_API_URL` |
| `MOSSLINE_ADMIN_USER` | `ML_SMOKE_ADMIN_USERNAME` |
| `MOSSLINE_ADMIN_PASSWORD` | `ML_SMOKE_ADMIN_PASSWORD` |

旧 `AUTH_SESSION_HOURS` 不再读取，请改用带单位的 `ML_AUTH_SESSION_TTL`，例如 `24h`。更新后运行 `make docker-config` 和 `make docker-up`，继续使用原数据库和附件目录。

## 数据持久化与迁移

数据库和附件分别挂载到当前 Compose 目录下的 `./data/mysql`、`./data/uploads`。服务更新使用 `make docker-up`，常规关闭使用 `make docker-down`。

API 启动时自动迁移，也可在 MySQL 启动且健康后独立执行：

```sh
make docker-up SERVICE=mysql
make docker-build SERVICE=api
make docker-migrate
```

从原宿主机 API 切换到容器 API 时，将原数据库和附件放入 `./data/mysql`、`./data/uploads` 后启动即可。API 进程以 UID/GID `10001:10001` 运行，首次启动前需确保附件目录可写：

```sh
mkdir -p data/mysql data/uploads
sudo chown -R 10001:10001 data/uploads
```

从宿主机导入或恢复附件后也需恢复该目录所有权。

若上传附件返回 `500` 且错误信息为“附件操作失败”，通常是因为 `data/uploads` 由 Docker 以 root 身份创建、API 进程无写入权限；执行 `sudo chown -R 10001:10001 data/uploads` 后重试即可。

## 备份与恢复

数据库备份使用容器内的应用账号，不在命令中展开密码：

```sh
docker compose exec -T mysql sh -c \
  'MYSQL_PWD="$MYSQL_PASSWORD" exec mysqldump --no-tablespaces --single-transaction --skip-lock-tables -u "$MYSQL_USER" "$MYSQL_DATABASE"' \
  > mossline-db.sql
```

附件备份直接打包宿主机数据目录：

```sh
tar -czf mossline-uploads.tar.gz -C data/uploads .
```

需要一致的数据库与附件快照时，先停止 Web 和 API，完成两份备份后再通过 `make docker-up` 恢复服务。不要将备份文件放入版本库。

恢复数据库会写入目标数据库，应先停止 API 并确认使用正确的项目和备份；在空数据库或已处理冲突的目标数据库上执行：

```sh
docker compose exec -T mysql sh -c \
  'MYSQL_PWD="$MYSQL_PASSWORD" exec mysql -u "$MYSQL_USER" "$MYSQL_DATABASE"' \
  < mossline-db.sql
mkdir -p data/uploads
tar -xzf mossline-uploads.tar.gz -C data/uploads
sudo chown -R 10001:10001 data/uploads
make docker-up
```

## 验证

```sh
make docker-config
make docker-build
make docker-up
curl --fail http://localhost:8080/healthz
curl --fail http://localhost:8080/
curl --fail http://localhost:8080/admin/
curl --fail http://localhost:8080/admin/login
ML_SMOKE_API_URL=http://localhost:8080 \
ML_SMOKE_ADMIN_USERNAME=admin \
ML_SMOKE_ADMIN_PASSWORD='实际管理员密码' make smoke
```

冒烟测试会创建并清理测试内容，应在测试环境执行。验证另一套隔离环境时，使用 `docker compose --env-file <测试配置> -p <独立项目名>`，并为三个宿主机端口设置空闲值，避免读写现有数据目录或占用现有端口。
