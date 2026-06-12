# H5 案例资源审计

更新时间：2026-06-12

## 范围

本次只检查原公司展示小程序中迁移到官网的 3 个 H5 案例：

| source_id | 标题 | 原 H5 |
|---|---|---|
| 29 | 未来七都，【岛居漫游】生活图鉴 | https://h5.g-shot.cn/html/46a94cffdee1dd15/ |
| 39 | 元社CLUB | https://h5.g-shot.cn/html/a0e1f2bd3c24b7db3/ |
| 40 | 南京香港置地城市艺术节 | https://h5.g-shot.cn/html/932a7a1b2714ee78/ |

## 已确认资源

当前本地可用的真实来源素材只有原展示小程序迁移封面：

| source_id | 本地封面 |
|---|---|
| 29 | /outputs/site-assets/cases/de_program_29__.jpeg |
| 39 | /outputs/site-assets/cases/de_program_39__CLUB.png |
| 40 | /outputs/site-assets/cases/de_program_40__.png |

这些封面来自原 `de_program.img` 的 OSS 图片，不是 H5 真实运行首屏。

## 访问诊断

- 系统 DNS 解析 `h5.g-shot.cn` 时命中 Clash/Fake-IP：`198.18.4.191`。
- 通过 DoH 查询真实解析为：`47.92.230.87`。
- 指定真实 IP 直连 `https://h5.g-shot.cn/html/<hash>/` 仍然 SSL 握手失败或空响应。
- 指定真实 IP 直连 `http://h5.g-shot.cn/html/<hash>/` 为空响应。
- `47.92.230.87:22` 与 `47.92.230.87:8919` TCP 可达，但 SSH 在服务端版本交换前关闭连接。
- 本机存在 `id_ed25519_aliyun_juxiang_readonly`，但当前无法完成 SSH 握手。

## OSS 探测

- `https://g-shot.oss-cn-hangzhou.aliyuncs.com/h5/<hash>/` 返回 200 但内容长度为 0，表现为目录占位对象。
- `https://g-shot.oss-cn-hangzhou.aliyuncs.com/h5/<hash>/index.html` 返回 404。
- `https://g-shot.oss-cn-hangzhou.aliyuncs.com/html/<hash>/index.html` 返回 404。
- Bucket list 请求返回 403，未授权时无法枚举目录。
- 常见 H5 文件名探测未命中：`index.php`、`index.html`、`js/index.js`、`css/index.css`、`img/bg.jpg`、`share.jpg`、`cover.png` 等。

## 官网处理策略

- 官网卡片点击不直接跳原 H5，避免用户落到错误页。
- H5 详情弹层保留“尝试打开原 H5”和“复制链接”，用于微信内或客户环境复核。
- H5 展示改为“截图集”结构，当前先使用迁移封面作为截图位。
- 后续如从服务器或 OSS 拿到真实首屏/分屏截图，只需要更新 `index-original-style.html` 中的 `H5_SCREENSHOT_SETS`。

## 继续查找所需权限

要真正进入服务器或 OSS 找 H5 包，需要至少提供一种：

- `47.92.230.87` 的可用 SSH 用户、端口、密钥或跳板方式。
- 阿里云 OSS AccessKey/STS，且具备 `g-shot` bucket 的 list/get 权限。
- 服务器上 H5 根目录路径，例如 `/www/wwwroot/h5.g-shot.cn/html/` 或对应 Nginx 配置路径。
