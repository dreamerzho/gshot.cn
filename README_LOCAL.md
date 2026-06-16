# 巨象传播官网本地说明

## 本地启动

本项目使用 Express 直接提供官网、后台和接口服务。

启动命令：

```bash
npm install
npm start
```

本地访问地址：

- 官网：`http://127.0.0.1:3000/index.html`
- 后台：`http://127.0.0.1:3000/admin/`
- 接口：`http://127.0.0.1:3000/api/works`

如需指定后台账号、密码和端口，可使用环境变量：

```bash
ADMIN_USER=your-user ADMIN_PASS=your-password PORT=3000 npm start
```

正式部署时必须改掉默认后台账号密码。

## 当前已具备的能力

- `index.html` 为当前官网主页面。
- 案例区优先读取 `/api/works?enabled=1`。
- 如果接口不可用，会回退到页面内置演示数据，便于静态预览。
- 后台支持图片/视频上传，以及案例新增、编辑、删除。
- 小程序案例默认复用原始图片、视频、H5 地址，不重复上传媒体。
- 对外案例分类统一收敛为五类：`互动开发`、`视觉设计`、`IP插画`、`视频影像`、`内容推文`。
- 没有线上正式落地页的小程序案例，可通过 `mini-program-demo.html` 做模拟预览。
- 上传文件目录：`admin/uploads/`
- 作品数据库：`admin/data/works.db`

## 小程序案例导入

如需把现有小程序案例导入官网后台，可执行：

```bash
node tools/import_miniprogram_cases.js
```

默认行为：

- 直接复用原始小程序 / OSS 媒体地址；
- 不把媒体重新拷贝或上传到官网目录；
- 将细分类别映射到官网的五个对外分类；
- 为小程序记录补充本地模拟预览链接：
  `/mini-program-demo.html?source_table=de_program&source_id=...`
- 保留 `source_table` 与 `source_id`，便于去重和后续刷新；
- 导入检查报告写入 `outputs/migration/`。

如需按源数据刷新已导入记录：

```bash
node tools/import_miniprogram_cases.js --refresh
```

`--local-assets` 仅用于离线预览，会把记录指向本地导出素材，而不是原始线上媒体地址。

## 测试

在 `npm start` 运行状态下执行：

```bash
npm test
```

测试覆盖：

- 官网页面可打开；
- 案例区正常渲染；
- 导航栏正常固定；
- `/api/works` 返回 JSON；
- 案例分类限制在五个对外分类内；
- 至少一个小程序案例可打开模拟预览页；
- `/admin/` 需要登录；
- 登录后的后台页面可正常加载；
- 文件上传可用；
- 临时案例新增/删除可用；
- 临时上传文件能被清理。

## 部署注意事项

部署时优先发布代码，再同步当前运行数据。

必须保留的运行时目录：

- `admin/data/works.db`
- `admin/uploads/`

除非明确要做离线/本地素材模式，否则不要把 3GB+ 的原始素材导出包整体部署到公网目录。
常规站点素材应保留在 `assets/site/`，小程序案例继续复用原始线上媒体地址。
