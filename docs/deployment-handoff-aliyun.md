# 巨象传播官网阿里云部署交付说明

交付对象：阿里云 ECS / 服务器管理员  
项目类型：Node.js + Express 静态官网与轻量 CMS  
当前主站入口：`index.html`  
后台入口：`/admin/`  
作品接口：`/api/works`
目标域名：`www.g-shot.cn`  
目标服务器：阿里云 ECS

## 0. 当前交付状态

结论：当前整合版本已经达到“可交付到服务器做预览部署 / 准生产验收”的程度。

最近一次本地验收：

- 验收时间：2026-06-16；
- 验收目录：`D:\projects\index-integration`；
- 当前分支：`codex/fix-website-polish`；
- 本地服务：`http://127.0.0.1:3110/`；
- 根路径 `/`：已明确 `302` 跳转到 `/index.html`；
- `npm test`：全 PASS；
- `npm audit --omit=dev`：0 vulnerabilities；
- 官网前台、后台 CMS、案例分类、H5 预览、小程序 demo、VR 视频入口、设计组图弹窗均通过自动化 smoke test；
- 必需的前端资源已经解除 Git 忽略并纳入待提交范围；
- `dist/`、临时日志、`node_modules/`、运行时上传目录不作为源码交付。

仍需在正式上线前由服务器侧完成：

- 当前可临时沿用本地默认后台凭据做预览部署；正式上线前必须设置新的 `ADMIN_USER`、`ADMIN_PASS`；
- 单独拷贝当前 `admin/data/works.db` 到生产同路径；
- 如生产已有后台上传素材，同步 `admin/uploads/`；
- 配置 Nginx、域名、HTTPS 证书；
- 确认 OSS / CDN 媒体域名支持 HTTPS，避免 mixed content；
- 做一次公网域名下的人工验收。

### 0.1 `works.db` 的影响与推荐方式

`admin/data/works.db` 是当前官网作品库的运行时数据文件，里面包含案例标题、分类、标签、封面 URL、视频 URL、H5 链接、小程序 demo 入口、精选排序等数据。

影响：

- 如果部署时不拷贝这份数据库，服务器会启动一个空库或旧库，前台案例会缺失或不是当前整理后的 170 条；
- 如果把数据库提交进 Git，后续后台每次编辑都会造成二进制文件变化，容易冲突，也可能把生产运营数据误覆盖；
- 如果本地和生产各自编辑，最终必须确定哪一份是权威数据，否则会发生内容回退。

推荐：

- 本次首次部署：把当前本地 `admin/data/works.db` 单独拷贝到阿里云 ECS 的同路径；
- 部署后：生产服务器上的 `admin/data/works.db` 作为权威库；
- 后续发布代码：默认不要覆盖生产 `works.db`，除非先备份并明确要用新库替换；
- 每次后台批量调整前后都备份 `works.db`。

### 0.2 OSS / HTTPS 的影响与推荐方式

官网启用 HTTPS 后，如果页面里加载 `http://` 视频或图片，浏览器可能判定为 mixed content。图片有时会被允许但不稳定；视频更容易被拦截、无法播放，或者在不同浏览器表现不一致。

影响：

- 案例封面、视频可能在本地能看，公网 HTTPS 域名下无法加载；
- H5 预览页中的远程资源也可能受原页面协议和跨域策略影响；
- 如果视频域名不支持 HTTPS，即使代码正确，浏览器也可能不播放。

推荐：

- 官网域名 `www.g-shot.cn` 使用 HTTPS；
- OSS / CDN 媒体 URL 尽量统一为 HTTPS；
- 对 `g-shot.oss-cn-hangzhou.aliyuncs.com` 这类视频地址，先验证 `https://...` 是否可访问和支持 Range 请求；
- 如果 OSS 原域名 HTTPS 表现不稳定，推荐绑定 CDN HTTPS 域名，再把数据库里的视频 URL 统一切到 CDN；
- 上线前至少抽查首页互动区、视频案例、H5 预览和小程序 demo 的媒体加载。

## 1. 部署结论

本项目当前不是传统前后端分离工程，也没有构建步骤。部署时应把整合目录作为一个 Node.js 服务运行，由 Express 同时提供：

- 官网静态页面；
- 后台管理页面；
- 作品 JSON API；
- 本机上传文件访问 `/uploads/...`。

生产环境建议由 Nginx 对外提供 `80/443`，反向代理到本机 Node.js 端口，例如 `127.0.0.1:3000`。阿里云安全组只开放 `80/443`，不要直接公网开放 `3000`。

服务端已配置根路径跳转：

```text
/ -> /index.html
```

因此部署后用户访问域名根路径也会进入当前最终官网版本。

## 2. 最重要的媒体资产策略

当前代码有两种媒体写入方式，部署前必须区分。

### 2.1 后台上传方式

后台拖拽或选择文件上传时，前端会调用：

```text
POST /api/upload
```

服务端处理逻辑：

- 使用 `multer` 接收文件；
- 文件写入服务器本地目录：`admin/uploads/`；
- 数据库只保存相对地址：`/uploads/<uuid>.<ext>`；
- 访问时由 Express 静态暴露：`/uploads/...`。

限制：

- 图片最大 `10MB`；
- 视频最大 `500MB`；
- 支持图片：JPG / PNG / WebP / GIF；
- 支持视频：MP4 / WebM / QuickTime。

结论：后台上传不会写入 OSS，也不会自动同步到 OSS。它适合少量补充素材，不适合批量迁移已有案例媒体。

### 2.2 OSS 复用方式

如果图片或视频已经在 OSS 中存在，最快、最稳的方式是不要重新上传文件，而是把 OSS 公网 URL 直接写入数据库字段。

主要字段：

| 字段 | 用途 | 推荐写入 |
| --- | --- | --- |
| `thumb_url` | 案例封面图 | OSS 图片 URL |
| `video_url` | 案例主视频 | OSS 视频 URL |
| `media_items` | 系列图 / 系列视频 | JSON 数组，条目为 `{type,url,title,caption}` |
| `poster_url` | 视频 poster，可选 | OSS 图片 URL |
| `mini_qrcode` | 小程序码，可选 | OSS 图片 URL |

`media_items` 示例：

```json
[
  {
    "type": "image",
    "url": "https://jifenoss.g-shot.cn/example/image.jpg",
    "title": "系列海报 1",
    "caption": ""
  },
  {
    "type": "video",
    "url": "https://g-shot.oss-cn-hangzhou.aliyuncs.com/example/video.mp4",
    "title": "项目视频",
    "caption": ""
  }
]
```

当前整合库的媒体分布：

- 作品总数：`170`；
- 封面图：`170` 条全部是 OSS URL；
- 视频：`67` 条是 OSS URL；
- 当前数据库中没有案例依赖 `/uploads/` 本机上传目录。

因此，本次部署应优先复制 `admin/data/works.db`，保留里面已有 OSS URL，不需要把 OSS 文件下载到服务器，也不需要重复上传。

### 2.3 现有上传案例如何快速复用 OSS

这里说的是“上传案例”本身的图片和视频，不是 H5 / 小程序案例。

如果旧服务器或旧后台中已经有案例记录，并且媒体文件已经在 OSS：

1. 从旧数据源导出案例元数据，不导出媒体二进制文件。
2. 确认每条案例的封面、视频、系列素材对应 OSS object key 或完整 URL。
3. 如果旧数据是 object key，则拼成公网 URL。
4. 把 URL 写入 `works.db` 的 `thumb_url`、`video_url`、`media_items` 字段。
5. 前台和后台会直接读取这些 URL 展示，不需要经过 `/api/upload`。

当前代码里的历史主机规则：

- 图片默认主机：`https://jifenoss.g-shot.cn/`
- 视频默认主机：`http://g-shot.oss-cn-hangzhou.aliyuncs.com/`

生产站如果启用 HTTPS，视频地址也必须改成 HTTPS 或接入支持 HTTPS 的 CDN 域名，否则浏览器可能因为 mixed content 拦截视频加载。建议统一使用 HTTPS 媒体域名。

## 3. 数据库与持久化

数据库文件：

```text
admin/data/works.db
```

这是 `sql.js` 文件数据库，不是 MySQL / PostgreSQL。服务写入作品时会把整个数据库文件重新导出并覆盖写回。

生产注意事项：

- `admin/data/works.db` 必须部署到持久化磁盘；
- Node.js 进程必须对 `admin/data/` 有读写权限；
- 不要用多进程 cluster 同时写同一个 `works.db`；
- 不要同时启动多个服务实例指向同一个数据库文件；
- 每次发布前先备份 `works.db`；
- 后台修改案例前后建议做定时备份。

建议备份：

```bash
mkdir -p backups
cp admin/data/works.db "backups/works.$(date +%Y%m%d-%H%M%S).db"
```

如果生产环境后续有人通过后台上传新文件，还要同步备份：

```text
admin/uploads/
```

## 4. 服务器环境要求

建议环境：

- 阿里云 ECS；
- Linux x86_64；
- Node.js 18 LTS 或 20 LTS；
- Nginx；
- PM2 或 systemd 管理 Node.js 进程；
- 站点目录位于 `/var/www/gshot.cn` 或管理员指定目录。

安装依赖：

```bash
cd /var/www/gshot.cn
npm ci
```

如果没有 `package-lock.json` 或环境不适合 `npm ci`，再使用：

```bash
npm install
```

## 5. 生产环境变量

必须设置：

```bash
PORT=3000
ADMIN_USER=<后台用户名>
ADMIN_PASS=<强密码>
NODE_ENV=production
```

注意：

- 不要使用开发默认账号密码；
- 不要把密码写入 Git；
- 不要把 `.env`、日志、截图发到外部；
- 启动日志不应打印 `ADMIN_PASS`。

如果用 PM2，可建立 `ecosystem.config.cjs`：

```js
module.exports = {
  apps: [
    {
      name: "gshot-site",
      script: "admin/server.js",
      cwd: "/var/www/gshot.cn",
      env: {
        NODE_ENV: "production",
        PORT: "3000",
        ADMIN_USER: "replace-me",
        ADMIN_PASS: "replace-me"
      }
    }
  ]
};
```

启动：

```bash
pm2 start ecosystem.config.cjs
pm2 save
pm2 status
```

## 6. Nginx 反向代理建议

示例：

```nginx
server {
    listen 80;
    server_name www.g-shot.cn g-shot.cn;

    client_max_body_size 520m;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

如果启用 HTTPS：

- 配置阿里云 SSL 证书或 Let's Encrypt；
- 媒体 OSS / CDN URL 也必须支持 HTTPS；
- 后台上传视频最大 `500MB`，Nginx `client_max_body_size` 必须大于该值。

## 7. 发布步骤

1. 在服务器创建站点目录。
2. 上传 Git 交付代码与必需静态资源。
3. 单独上传当前数据库文件：`admin/data/works.db`。
4. 如果已有生产后台本机上传文件，上传 `admin/uploads/`。
5. 安装依赖：`npm ci`。
6. 设置 `PORT`、`ADMIN_USER`、`ADMIN_PASS`。
7. 用 PM2 或 systemd 启动 `node admin/server.js`。
8. 配置 Nginx 反向代理。
9. 配置阿里云安全组，只开放 `80/443`。
10. 做发布后核验。

## 8. 发布后核验

在服务器本机：

```bash
curl -I http://127.0.0.1:3000/
curl -I http://127.0.0.1:3000/index.html
curl http://127.0.0.1:3000/api/works | head
```

通过公网域名核验：

```text
https://www.g-shot.cn/index.html
https://www.g-shot.cn/api/works
https://www.g-shot.cn/admin/
```

人工检查：

- 官网首页可打开；
- 访问根路径会进入最终官网；
- 案例区能显示真实案例；
- 封面图能加载；
- 视频案例能播放；
- 后台需要账号密码；
- 后台列表能显示全部案例；
- 新增或编辑一条测试案例后刷新仍保留；
- 如果上传测试文件，确认 `/uploads/...` 可访问，并确认 `admin/uploads/` 被纳入备份。

## 9. OSS 相关检查清单

部署前请服务器管理员确认：

- OSS bucket 或 CDN 域名允许公网读取；
- 图片 URL 直接浏览器打开返回 `200`；
- 视频 URL 支持浏览器播放；
- 视频响应最好支持 Range 请求；
- 视频 `Content-Type` 正确，例如 `video/mp4`；
- HTTPS 站点下不要使用 HTTP 媒体 URL；
- 如果使用 CDN，刷新或预热关键案例封面与视频。

## 10. 回滚方案

发布前保留：

- 上一版代码目录；
- 上一版 `admin/data/works.db`；
- 上一版 `admin/uploads/`。

回滚步骤：

1. 停止当前 Node.js 服务。
2. 恢复上一版代码目录。
3. 恢复上一版 `works.db`。
4. 恢复上一版 `admin/uploads/`。
5. 重启服务。
6. 重新检查 `/api/works`、首页和后台。

## 11. 当前不建议做的事

- 不要把 OSS 上已有的大量图片和视频重新上传到服务器；
- 不要把 3GB+ 原始素材包部署进公网目录；
- 不要用 `git add .` 把 `node_modules/`、临时导出、原始压缩包、视频素材全部提交；
- 不要直接公开 Node.js 的 `3000` 端口；
- 不要多进程同时写同一个 `works.db`；
- 不要在生产环境继续使用开发默认密码。

