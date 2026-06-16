# 巨象官网开发文档

更新日期：2026-06-16

本文档用于记录巨象官网当前架构、开发约定、模块边界和后续渐进式更新方法。后续新增功能、视觉调整、后台能力、部署变更，都应优先补充本文档，再进入实现。

## 1. 项目目标

官网目标不是重新做一个营销模板，而是在现有黑红高对比、科技感、品牌化视觉方向上，逐步完善为可部署、可运营、可维护的公司官网。

当前阶段的核心目标：

- 正式入口使用 `index.html`；保留 `index-original-style.html` 作为旧版/开发参考备份。
- 通过后台管理案例作品，避免每次更新都直接改静态 HTML。
- 复用原小程序和 OSS 资产，减少重复上传和资产割裂。
- 支持小程序、H5、推文、设计、视频等历史案例在官网统一展示。
- 本地完成开发和验证，再部署到阿里云 ECS，目标域名为 `www.g-shot.cn`。

## 2. 当前入口与运行方式

本地开发命令：

```bash
npm install
npm start
```

本地访问地址：

- 官网当前主入口：`http://127.0.0.1:3000/index.html`
- 后台管理：`http://127.0.0.1:3000/admin/`
- 作品 API：`http://127.0.0.1:3000/api/works`
- 小程序案例预览：`http://127.0.0.1:3000/mini-program-demo.html?source_table=de_program&source_id=<id>`

后台账号通过环境变量配置。本地可沿用开发默认值，生产环境必须覆盖：

```bash
ADMIN_USER=your-user ADMIN_PASS=your-password PORT=3000 npm start
```

## 2.1 多 session 与 worktree 协作约定

多个 Codex session 不能同时在同一个目录切换不同分支。`D:\projects\index` 同一时间只能 checkout 一个 Git 分支；任何一个 session 执行 `git switch`，都会影响所有正在使用这个目录的 session。

团队并行开发必须采用 `git worktree`，一个专项绑定一个独立目录和一个独立分支。推荐安排：

```text
D:\projects\index                       主协调目录 / 集成检查，不再作为并行专项共用目录
D:\projects\index-case-taxonomy          案例分类与案例展示分组专项
D:\projects\index-mobile-ui              手机端官网界面优化专项
D:\projects\index-h5-showcase            H5 案例下载与展示专项
D:\projects\index-mini-program-demo      小程序真实结构 demo 专项
D:\projects\index-design-gallery         设计类案例弹窗/缩放/组图展示专项
```

对应分支：

```text
codex/case-taxonomy
codex/mobile-ui
codex/h5-case-showcase
codex/mini-program-demo-special
codex/design-gallery
```

初始化命令示例：

```powershell
cd D:\projects\index
git worktree add D:\projects\index-case-taxonomy codex/case-taxonomy
git worktree add D:\projects\index-mobile-ui codex/mobile-ui
git worktree add D:\projects\index-h5-showcase codex/h5-case-showcase
git worktree add D:\projects\index-mini-program-demo codex/mini-program-demo-special
git worktree add D:\projects\index-design-gallery -b codex/design-gallery
```

每个 session 启动后必须先确认：

```powershell
pwd
git branch --show-current
git status --short --branch
```

约束：

- 不允许多个 session 共用 `D:\projects\index` 做并行开发。
- 不允许在别的专项 worktree 中切换分支。
- 不允许回滚、删除或整理其他专项的未提交文件。
- 每个专项只修改自己负责的文件范围；如果必须跨范围修改，要先在本开发文档记录原因。
- 每个专项完成后必须在自己的 worktree 中提交，提交信息写清楚专项名称和影响范围。
- 主协调目录只负责拉取、检查、合并已经提交的分支，不直接承载大量未提交开发。

合并门槛：

```powershell
npm test
node -e "const fs=require('fs'); const s=fs.readFileSync('index.html','utf8'); const m=s.match(/<script>([\s\S]*)<\/script>\s*<\/body>/); if(!m) throw new Error('inline script not found'); new Function(m[1]); console.log('index inline script syntax ok')"
```

集成合并建议统一进入 `codex/integration-website`：

```powershell
cd D:\projects\index
git switch -c codex/integration-website
git merge codex/case-taxonomy
git merge codex/mobile-ui
git merge codex/h5-case-showcase
git merge codex/mini-program-demo-special
git merge codex/design-gallery
npm test
```

如果某个分支还没有提交，只是工作区未提交改动，则不能算作可合并成果；需要先回到对应 worktree 提交，再进入集成分支合并。

## 3. 目录结构

关键文件和目录：

```text
D:\projects\index
├─ index.html                         当前官网正式入口
├─ index-original-style.html          旧版/开发参考备份
├─ Untitled-1.html                    早期旧版备份
├─ mini-program-demo.html             小程序/H5 案例模拟预览页
├─ admin\
│  ├─ server.js                       Express 服务、API、上传、认证、静态资源
│  ├─ index.html                      作品管理后台
│  ├─ data\works.db                   sql.js 作品数据库
│  └─ uploads\                        后台上传文件
├─ assets\site\                       官网精选轻量素材
├─ assets\miniprogram-demos\          小程序源码索引输出
├─ tools\
│  ├─ import_miniprogram_cases.js     从原小程序内容迁移案例到官网 CMS
│  └─ build_miniprogram_demo_index.js 生成小程序源码索引
├─ 小程序\                            公司开发过的客户小程序源码
├─ 小程序源码\                        公司自身展示小程序源码，仅作参考
├─ outputs\                           素材清单、迁移报告等输出
└─ test-playwright.js                 本地烟雾测试
```

## 4. 前台官网

当前主工作页面是：

```text
index.html
```

现状：

- 视觉方向：黑底、红色品牌点缀、科技感动效。
- 顶部导航应保持全页面固定可见。
- 主要模块包括品牌介绍、心智飞轮、案例作品、品牌/项目 Logo、联系 CTA。
- 案例作品模块优先从 `/api/works?enabled=1` 获取数据。
- API 不可用时，页面保留内置兜底案例，方便静态预览。
- 设计类或无外链/无视频的纯图片案例在官网内打开图片查看弹窗，不再直接跳转到原图 URL；弹窗支持关闭按钮、遮罩关闭、ESC、滚轮缩放、拖拽平移和移动端双指缩放。

前台开发原则：

- 不改变当前大的审美方向。
- 不做无关的大重构。
- 优先修当前页面真实问题：展示错位、交互不可点、素材错误、移动端溢出。
- 案例数据优先走后台和 API，不再把新案例硬编码进页面。
- 静态兜底案例只作为 API 失败时的预览，不作为长期数据源。

## 5. 后台与 API

服务入口：

```text
admin/server.js
```

当前能力：

- Express 静态服务。
- Basic Auth 保护后台和写接口。
- `sql.js` 本地数据库存储作品数据。
- `multer` 支持图片、视频、二维码等文件上传。
- `/api/works` 支持作品列表、创建、更新、删除。
- `/api/upload` 支持后台文件上传。
- `/uploads` 提供后台上传文件访问。

作品表关键字段：

```text
title            案例标题
type             官网分类
description      案例描述
thumb_url        封面图
video_url        视频地址
media_items      系列稿件/系列视频 JSON 数组
link_xhs         小红书链接
link_douyin      抖音链接
link_video       视频链接
link_mini        小程序链接
link_other       其它链接或本地 demo 链接
link_name        链接按钮文案
mini_qrcode      小程序二维码
project_name     项目/客户名称
source_table     原始来源表
source_id        原始来源 ID
source_meta      原始来源元数据 JSON
sort_order       排序
enabled          是否启用
```

后台开发原则：

- 后台优先满足运营需求，不追求复杂 CMS。
- 保持上传、编辑、排序、启用/停用稳定。
- 不随意修改已有字段语义。
- 新增字段前先确认前台是否真实需要。
- 生产部署前必须修改默认后台密码。

## 6. 案例分类

官网当前只展示五个公开一级分类：

```text
互动开发
视觉设计
IP插画
视频影像
内容推文
```

迁移脚本会把原小程序中更细碎的分类归集到这五类。原始细分类不再作为一级筛选，而是作为卡片标签展示，例如 `活动`、`价值`、`主kv主视觉`、`节日节气`、`手绘`、`表情包`、`小程序`、`H5`、`案名发布`、`实拍`、`动态海报` 等。

分类约束：

- 不在官网前台继续扩散细碎一级分类。
- 新增案例时先归入五个一级分类之一。
- 原始细分类、项目节点、表现形式作为标签保留。
- 如果未来确实需要新增公开分类，应同步更新前台筛选、后台选项、迁移脚本和测试。

## 7. 素材策略

官网部署不应携带 3GB+ 的全量素材包。

当前素材策略：

- 官网直接使用的轻量素材放在 `assets/site/`。
- Logo 图形素材放在 `assets/site/logos/`。
- 后台新上传素材放在 `admin/uploads/`。
- 从原小程序迁移来的案例优先复用原 OSS URL。
- 小程序源码只用于本地生成 demo 索引和专项模拟，不直接作为整包公开部署素材。

不要做的事：

- 不要把 `/root/juxiang_assets_export_*.tar.gz` 或解压后的全量素材直接部署进官网。
- 不要为了一个案例复制整套历史素材。
- 不要破坏原始 Logo 图形比例和形态；可反白处理，但不能变形、裁断或用文字代替图形。

## 8. 小程序与 H5 案例展示

小程序/H5 是官网案例模块的一部分，不是独立项目主线。

当前状态：

- `de_program` 记录已导入官网 CMS。
- `raw_type=1` 的 H5 案例优先打开原 H5 链接。
- `raw_type=2` 的小程序案例优先进入本地模拟预览页。
- 小程序预览入口为 `mini-program-demo.html`。
- 本地客户小程序源码位于 `小程序\`。

已知代表案例：

```text
source_id=28  万科昆吾      wx2120aebe111f725d
source_id=30  百年翠丽      wx85e7ffbd251c1f99
source_id=33  滨江建杭上品荟 wxf946eecf91319fd1
source_id=34  绿城·映月谷   wxd1aa7d751eb6043f
source_id=35  NJ仁恒会      wxef11e3fa48747792
source_id=36  MoC星辉时光城 wxd908e909309aa3a7
source_id=37  景顺-胤璞     wx29118bbe57770cbb
source_id=41  义乌望品      wx875c9b0fc60d0dde
source_id=42  瑞CLUB        wx0ffc277384ec38ef
```

小程序 demo 的渐进式开发原则：

- 不破坏 `小程序\` 内的原源码。
- 不依赖已下架或过期的小程序线上状态。
- 优先从 WXML、WXSS、JS data、OSS 图片路径恢复真实视觉和结构。
- 通用转换只作为兜底；关键案例应逐步建设项目专用 renderer。
- 微信授权、手机号绑定、登录弹窗不能默认显示；必须尊重原始 data 初始状态或做显式模拟。
- 小程序专项开发内容后续可继续补充到本章，不需要影响官网其它模块。

## 9. 数据迁移与刷新

从原小程序内容导入官网 CMS：

```bash
node tools/import_miniprogram_cases.js
```

刷新已有导入记录：

```bash
node tools/import_miniprogram_cases.js --refresh
```

生成小程序源码索引：

```bash
node tools/build_miniprogram_demo_index.js
```

迁移原则：

- 保留 `source_table` 和 `source_id`，用于去重和未来同步。
- 保留 `source_meta`，方便追溯原 AppID、路径、封面、H5 链接。
- 默认复用原 OSS 资产 URL。
- 只在明确需要离线预览时使用本地素材模式。

## 10. 测试与验收

每次官网功能修改后至少执行：

```bash
npm test
```

当前烟雾测试覆盖：

- 官网页面可打开。
- 作品区可渲染。
- 顶部导航固定可见。
- `/api/works` 正常返回。
- 分类只包含五个公开分类。
- 至少一个小程序案例能打开模拟预览。
- 后台需要认证。
- 后台认证后可访问。
- 文件上传可用。
- 临时作品创建/删除可用。
- 临时上传文件可清理。
- 页面无关键 console/page error。

人工验收清单：

- 桌面端首屏视觉完整。
- 移动端无文字溢出、按钮遮挡、横向滚动。
- 案例卡片可点击，链接类型正确。
- 设计/纯图片案例点击后停留在官网内，图片弹窗可见，可滚轮缩放、拖拽移动、重置缩放、遮罩关闭、关闭按钮关闭和 ESC 关闭。
- 视频弹层可打开和关闭。
- 小程序 demo 不默认展示错误授权弹窗。
- Logo 图形没有变形或被文字替代。
- 后台新增作品后前台能正确展示。

## 11. 部署原则

部署顺序建议：

1. 本地完成开发。
2. 本地跑 `npm test`。
3. 本地浏览器人工检查主页面、后台、关键案例。
4. 备份生产服务器现有代码、数据库、上传目录。
5. 部署代码到服务器。
6. 单独部署或保留运行时数据库 `admin/data/works.db`。该文件不提交到 Git，随部署包/服务器备份交付。
7. 部署 `assets/site/` 和必要的 `admin/uploads/`。
8. 配置生产环境 `ADMIN_USER`、`ADMIN_PASS`、`PORT`。
9. 配置 Nginx、域名 `www.g-shot.cn` 和 HTTPS 证书。
10. 外网访问验证官网、后台、API、关键案例。

生产必须备份：

```text
admin/data/works.db
admin/uploads/
assets/site/
```

`admin/data/works.db` 是当前作品数据的权威运行时副本。代码仓库只保存 CMS 程序、静态页面和必要前端资产；部署时必须把 `works.db` 单独拷贝到服务器同一路径，并确保 Node.js 进程有读写权限。

首次部署推荐使用当前本地 `admin/data/works.db`。部署后，生产服务器上的 `works.db` 应作为权威库；后续代码发布默认不要覆盖生产库，除非先备份并明确要替换。

HTTPS 部署时必须检查 OSS / CDN 媒体 URL。官网如果通过 `https://www.g-shot.cn` 访问，而案例视频仍是 `http://` 地址，浏览器可能因为 mixed content 拦截播放。推荐上线前验证 OSS 的 HTTPS 视频地址是否可播放并支持 Range 请求；如不稳定，改用绑定 HTTPS 的 CDN 域名。

生产不建议部署：

```text
小程序.rar
小程序源码.rar
3GB+ 全量阿里云素材导出包
```

是否部署 `小程序\` 源码目录，应根据小程序 demo 专项方案决定。默认不作为公网静态素材暴露。

## 12. 渐进式更新流程

每次更新建议按以下格式记录：

```text
日期：
目标：
涉及文件：
数据变更：
素材变更：
测试结果：
待补问题：
```

开发步骤：

1. 先确认当前页面和模块范围。
2. 修改前查找相关文件和已有实现。
3. 小步提交一个可验证变化。
4. 跑自动测试。
5. 浏览器人工验证。
6. 更新本文档中对应章节。

禁止事项：

- 不要同时改无关模块。
- 不要为了视觉微调重写整页结构。
- 不要删除旧版备份文件。
- 不要覆盖用户或其它 agent 的未确认修改。
- 不要把临时调试端口、安全组、服务器命令写成永久部署假设。

## 13. 当前优先级

近期优先级：

1. 稳定 `index.html` 当前主视觉版本。
2. 完善作品后台的真实运营能力。
3. 修复开发类案例的小程序 demo 展示质量。
4. 校对合作品牌/合作项目 Logo。
5. 整理部署到云服务器的最小文件清单。
6. 做一次外网预览部署。

后续可扩展：

- 更细的作品排序和精选控制。
- 案例详情页或更完整的案例弹层。
- 小程序 demo renderer 注册表。
- 后台批量导入/刷新。
- 部署脚本和回滚脚本。
- 生产日志和健康检查。

## 14. 2026-06-12 手机端官网界面优化记录

目标：在不改变 `index.html` 黑红高对比、科技感、品牌化视觉方向的前提下，优先修复官网手机端正式展示体验。

涉及文件：
- `index.html`
- `docs/website-development.md`

变更点：
- 手机端固定导航改为 Logo、右上角预约按钮、下方四个主导航入口的紧凑布局，避免桌面导航在窄屏竖排挤压和遮挡首屏。
- 首屏移动端增加顶部安全间距，收敛主标题、Slogan 和按钮尺寸，按钮在 375px 级别窄屏下可自动纵向排列。
- 全局移动端约束横向溢出，降低大型轨道、流光等装饰动效在手机端的布局影响和性能压力。
- 统计、服务体系、心智飞轮、作品卡片、互动/团队/合作/信念模块增加移动端网格或纵向布局，避免文本过大、横排溢出和模块高度失控。
- 作品区移动端筛选条改为横向滚动胶囊，作品卡片单列展示并稳定标题/描述高度，缩略图和整卡点击区域保持清晰。
- H5 信息弹层、作品抽屉在手机端收敛到视口内，关闭按钮进入内容区域，避免顶部按钮不可点。
- 合作品牌与合作项目 Logo 墙在手机端保持双列卡片，收敛 Logo 容器和标题尺寸，避免 Logo 变形或卡片过高。
- 联系 CTA 移动端收敛标题、按钮和页脚信息尺寸，保证顶部预约入口跳转后可读可点。

数据变更：无。

素材变更：无。

测试结果：
- 浏览器验证 390x844、375x812、430x932：`documentElement.scrollWidth - clientWidth = 0`，无横向滚动。
- 移动端顶部导航 `#growth`、顶部预约按钮 `#cta`、首屏预约按钮 `#cta` 可正常跳转，目标模块未被固定导航遮挡。
- 作品卡片移动端前几张高度稳定，H5 信息弹层在视口内可阅读和关闭。
- 已执行 `npm test`：页面加载、作品区、固定导航、API、后台认证、上传/创建/删除、H5 静态信息弹层、无 console/page error 均通过；当前唯一失败项为 `test-playwright.js` 中作品分类期望值仍是乱码/旧编码文本，API 实际返回五类为 `开发类、推文、视频制作、视频拍摄、设计`。

待补问题：
- H5 案例是否改成完全直达原 H5 或本地详情页，属于 H5 案例专项，不在本次手机端 CSS 优化中处理。
- `test-playwright.js` 的作品分类期望值需要由测试/分类专项统一修正，避免与其它会话的分类改动冲突。
## 后台 CMS 专项更新（2026-06-15）

本次后台专项 worktree：`D:\projects\index-admin-cms`，分支：`codex/admin-cms`。

后台案例管理能力更新：

- 后台分类收敛为当前官网五大类：`互动开发`、`视觉设计`、`IP插画`、`视频影像`、`内容推文`。
- 案例表单继续保留并展示小程序迁移追踪字段：`source_table`、`source_id`、`source_meta`、`project_name`。
- 表单支持编辑封面、视频、太阳码、外链、项目名、排序权重、启用状态、H5 展示方向。
- 后台列表改为管理全量案例，不再只显示启用案例；停用案例在后台可继续编辑。
- 后台筛选支持：分类、项目名、来源表、关键词、启用状态、是否来自迁移、缺失封面、缺失项目名、缺失链接。
- 列表增加运营识别徽标：小程序迁移、停用、缺封面、缺项目名、缺链接。

API 与安全约束：

- 公开 `/api/works` 保持前台兼容，默认只返回启用案例。
- 新增后台专用 `/api/admin/works`，需要 Basic Auth，支持 `type`、`enabled`、`project_name`、`source_table`、`migrated`、`missing`、`q` 查询参数。
- 新增/编辑接口统一归一化输入：分类限制在五大类内，`source_meta` 若不是合法 JSON，会作为 `{"raw_text":"..."}` 保存，避免被当成页面或指令执行。
- 后台列表渲染用户输入时继续使用 `escapeHtml` / `escapeAttr`；删除确认只传 ID，再从本地数据取标题，避免标题注入 inline handler。
- 前台案例跳转新增 URL 安全过滤，只允许 `http(s)` 和站内相对资源/页面路径进入 `href`、`window.location` 或 `window.open`。
- 上传类型仍限制为图片和视频；图片落盘后限制 10MB，视频限制 500MB，超限文件会立即删除。

测试方式更新：

```powershell
npm test
```

`test-playwright.js` 现在覆盖：

- `/admin/` 未认证返回 401，Basic Auth 后可访问。
- `/api/works` 公开接口可返回启用案例。
- `/api/admin/works` 后台筛选接口可返回列表和五大类。
- 上传 1x1 PNG 后创建、编辑、删除临时案例，并清理上传测试文件。
- 编辑测试覆盖分类、项目名、迁移字段、启用状态、非法 `source_meta` 文本数据化保存。
- 前台 `#works` 区、H5、小程序 demo、设计组图弹窗无关键 JS 错误。

## 后台分类标签化更新（2026-06-15）

一级分类口径：

- `works.type` 只允许五大类：`互动开发`、`视觉设计`、`IP插画`、`视频影像`、`内容推文`。
- `抖音`、`小红书`、`H5互动`、`H5预约`、`小程序`、`CRM`、`AI搜索GEO`、`品牌战略`、`公众号运营`、`活动传播`、`IP打造` 等旧分类不再作为一级分类。
- 旧分类统一迁移或保留到 `works.tags`，作为运营检索、后台列表 chips、前台卡片标签使用。

数据与 API：

- `works` 表新增 `tags TEXT DEFAULT ''`。
- `works` 表新增 `media_items TEXT DEFAULT ''`，用于保存单个案例下的系列图片或系列视频。字段为 JSON 数组，条目结构为 `{type,url,title,caption}`，`type` 仅允许 `image` 或 `video`。
- 服务启动时会把旧 `type` 归一为五大类，并把旧值、`source_meta.raw_label`、H5/小程序识别标签合并进 `tags`。
- `/api/works` 公开返回的 `type` 应只包含五大类，`tags` 和 `media_items` 作为普通数据字段返回。
- `/api/admin/works` 新增 `tag` 查询参数，支持按标签筛选；`q` 关键词也会搜索 `tags`。
- `tools/import_miniprogram_cases.js` 导入时写入五大类 `type`，并把原 `label`、H5、小程序、短视频、公众号运营等维度写入 `tags`；脚本 schema 同步保留 `media_items` 字段。

前后台兼容：

- 后台左侧只显示 `全部 + 五大类`。
- 后台表单新增标签输入，逗号分隔；列表同时显示分类 badge 和标签 chips。
- 后台标签输入提供候选项按钮，候选标签来自常用运营标签和服务端 `commonTags`；点击候选项会自动加入或移除输入框标签。
- 后台表单新增“系列稿件 / 系列视频”维护区，支持手动添加素材 URL、多文件上传追加、删除条目，并可把系列图片设为封面。
- 后台列表会显示系列数量；没有单独封面但系列中有图片时，使用第一张系列图作为列表预览和“缺失封面”判断依据。
- 后台排序简化为“纳入精选 + 精选排位 + 展示日期 + 排序微调”：运营人员日常只需要判断是否精选，精选排位仅支持 1-6 位，数值权重不作为主要人工维护项。
- `works` 表新增 `featured_enabled`、`featured_rank`、`published_at`、`display_score`；`display_score` 由后台程序按精选、排位、展示日期、素材完整度、链接完整度、项目名和描述自动计算，不接受前端直接写入。
- 前台 `index.html` 分类筛选继续只显示五大类；卡片标签优先读取 `tags`，并兼容 `raw_label`、H5、小程序自动标签。
- 前台分类页按精选优先、精选排位、自动分、日期排序；首页“全部”先从每个一级分类吸收靠前精选案例，再补齐其它精选和普通案例，避免单一类目占满首屏。
- 前台主案例卡片和抽屉案例卡片的封面图左上角显示前 2 个标签，文字信息区继续显示标签 chips。
- 前台设计/IP 类系列图片进入现有图片查看器；视频系列在视频弹窗底部显示分段切换按钮；卡片右下角显示 `N 张` 或 `N 段` 系列数量。
- H5、小程序、设计组图逻辑不再依赖旧一级分类；CRM/GEO/H5预约入口改按标签识别。

测试补充：

- `npm test` 断言 `/api/works` 分类全集等于五大类。
- `npm test` 断言至少一条公开案例带 `tags`。
- `npm test` 覆盖 `/api/admin/works?tag=小程序`。
- `npm test` 覆盖新增/编辑案例时保存标签。
- `npm test` 覆盖后台标签候选项存在，以及前台封面标签 chips 存在。
- `npm test` 覆盖后台系列素材控件存在、创建案例保存 `media_items`，以及编辑案例时不丢失系列素材。

