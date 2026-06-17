# 官网省流方案

## 目标

- 首页首屏不加载大字体包、不加载原始大图。
- 作品、品牌、项目图片默认使用缩略图或轻量 WebP。
- 原图只在详情、预览或后台需要时加载。
- 后台新增内容后自动生成缩略图，避免人工漏处理。

## 省钱优先级

### P0：官网首页禁止加载 OTF 字体包

这是第一优先级。公网首页不允许加载 `.otf`、`.ttf` 字体包。

执行规则：
- 正文和标题默认使用系统字体栈。
- 特殊标题优先做成图片、SVG 或极小字体子集。
- 如确实需要字体，必须先子集化，只保留页面实际出现字符，并控制在几十 KB 以内。
- 上线检查 Network，首页不得出现 `.otf`、`.ttf` 请求。

### P0：首页只用缩略图

执行规则：
- 案例图、品牌 logo、项目 logo 默认只加载 WebP / AVIF / 小 PNG。
- 原图只允许在详情页、预览页或用户点击后加载。
- 品牌墙和项目墙默认使用 `brands-web`、`projects-web`。
- 作品卡片默认使用 `assets/site/thumbs`、`/uploads/thumbs` 或远程 manifest 映射缩略图。

### P0：视频不要自动加载

执行规则：
- 首页只放压缩封面。
- 视频必须用户点击后再加载。
- 原视频不直接作为首页资源请求。
- 后续优先接 CDN 或视频点播，避免 OSS 原视频裸链长期暴露。

### P1：开 OSS 防盗链

OSS 应配置 Referer 防盗链，防止其他网站嵌入图片或视频消耗流量。

建议：
- 白名单加入官网域名，例如 `https://www.g-shot.cn`、`https://g-shot.cn`。
- 如后台、预览环境需要访问，也加入对应域名。
- 空 Referer 是否允许要谨慎，允许空 Referer 会方便直接打开资源，但防盗链效果会变弱。

阿里云文档说明：OSS 可通过 Referer 访问规则阻止盗用文件，降低不必要的流量费用；同时建议配置云监控报警，防止恶意访问流量导致高额账单。
来源：https://help.aliyun.com/zh/oss/user-guide/reduce-the-risks-of-unexpectedly-high-fees-caused-by-malicious-access-traffic

### P1：买资源包

如果官网流量稳定，优先评估 OSS 下行流量包、存储包等资源包，通常比完全按量付费更可控。

来源：https://help.aliyun.com/zh/oss/resource-plan/

### P1：做监控报警

必须给 OSS 外网流出流量设置报警。

建议阈值：
- 100MB：低阈值提醒，用于发现异常。
- 500MB：明显异常提醒。
- 1GB：紧急提醒，排查爬虫、盗链或大文件误加载。

## 立即执行规则

1. 禁用外链 OTF/TTF 字体包。
   - 正文和标题使用系统字体栈。
   - 少量需要特殊字体的固定字样，优先做成压缩图片或 SVG。
   - 如必须用字体，只允许字体子集化，只保留页面实际出现的字符。

2. 禁用整套图标字体。
   - 公共页面不加载 Remixicon / iconfont 字体文件。
   - 少量图标用 CSS 文字符号、SVG sprite 或内联 SVG。
   - 后台管理页可保留图标字体，但不应影响公网首页。

3. 图片默认用轻量版本。
   - 作品卡片：`assets/site/thumbs` 或 `/uploads/thumbs`。
   - 远程 OSS 图：先生成 `assets/site/thumbs/remote/manifest.json`，首页按 manifest 加载本地缩略图。
   - 品牌墙/项目墙：使用 `brands-web`、`projects-web` 下的 WebP。
   - 原图保留给详情弹窗、H5 预览、后台查看。

4. 公司 logo 缩略图只使用左侧图形。
   - 收藏图、favicon、分享图使用 `assets/site/logo-juxiang-symbol.png`。
   - 不使用完整公司大图作为分享缩略图。

## 后台上传规则

1. 上传图片后立即生成 `/uploads/thumbs/*.jpg`。
2. 新增或编辑远程 OSS 案例后，异步刷新远程缩略图 manifest。
3. 上传原图保留在服务器，不进入 Git。
4. Git 只保存代码、固定站点资源和必要轻量缩略图。

## 部署检查项

每次上线前检查浏览器 Network：

- 不应出现 `.otf`、`.ttf`。
- 公共首页不应加载 `remixicon.woff2`。
- 首页作品图应优先命中 `/thumbs/`。
- 品牌墙、项目墙应优先加载 `.webp`。
- 首页首屏单个图片建议小于 80KB。
- 首页初始传输总量建议控制在 1MB 内；滚动加载内容另算。

## 后续优化方向

- 为 `index.html` 做 gzip / brotli 压缩。
- 图片响应加 `Cache-Control: public, max-age=31536000, immutable`。
- 远程缩略图按使用频率分层，只预置首页和常用案例，其余由服务器按需生成。
- 对固定大标题或特殊字体标题制作图片化资产，并压缩到 WebP / AVIF。
- 项目墙可分页或虚拟滚动，避免一次性请求全部 logo。
