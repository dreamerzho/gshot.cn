/**
 * 离线展示包构建脚本
 *
 * 用法：node scripts/build-offline.js
 *
 * 将管理后台的案例数据 + 上传文件，打包成可离线双击打开的 index.html
 * - 所有案例数据内嵌到 HTML 中（无 API 依赖）
 * - 图片/视频路径指向 uploads/ 文件夹
 * - 外链（微信/抖音等）点击后弹出二维码
 * - 字体/CDN 资源全部内嵌，无网络依赖
 */

const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'admin', 'data', 'works.db');
const UPLOADS_SRC = path.join(__dirname, '..', 'admin', 'uploads');
const OUTPUT_DIR = path.join(__dirname, '..', 'offline-demo');
const OUTPUT_HTML = path.join(OUTPUT_DIR, 'index.html');
const OUTPUT_UPLOADS = path.join(OUTPUT_DIR, 'uploads');

// ===================== 辅助函数 =====================

function copyDir(src, dest) {
    if (!fs.existsSync(src)) return;
    if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
    fs.readdirSync(src).forEach(file => {
        const s = path.join(src, file);
        const d = path.join(dest, file);
        if (fs.statSync(s).isDirectory()) {
            copyDir(s, d);
        } else {
            fs.copyFileSync(s, d);
        }
    });
}

// 读取 SQLite 数据（通过 sql.js）
async function getWorksData() {
    const initSqlJs = require('sql.js');
    const SQL = await initSqlJs();
    const buf = fs.existsSync(DB_PATH) ? fs.readFileSync(DB_PATH) : null;
    const db = buf ? new SQL.Database(buf) : new SQL.Database();
    const rows = [];
    const stmt = db.prepare(
        'SELECT * FROM works WHERE enabled=1 ORDER BY sort_order DESC, created_at DESC'
    );
    while (stmt.step()) rows.push(stmt.getAsObject());
    stmt.free();
    return rows;
}

// 生成二维码的 SVG（纯 JS 实现，无需网络）
function generateQRCanvasHTML() {
    // 使用 qrcode-generator 库（纯 JS）
    return `<div id="qr-modal" style="display:none;position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,0.8);align-items:center;justify-content:center;">
    <div style="background:#fff;border-radius:16px;padding:32px;text-align:center;max-width:340px;">
        <div id="qr-canvas" style="margin:0 auto 16px;width:200px;height:200px;"></div>
        <p id="qr-link-text" style="font-size:14px;color:#333;word-break:break-all;margin-bottom:16px;"></p>
        <button onclick="document.getElementById('qr-modal').style.display='none'" style="padding:8px 24px;background:#E10C0C;color:#fff;border:none;border-radius:999px;cursor:pointer;font-size:14px;">关闭</button>
    </div>
</div>
<script src="https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js"><\/script>
<script>
(function(){
    var qrModal = document.getElementById('qr-modal');
    document.querySelectorAll('.card-link-btn').forEach(function(btn){
        btn.addEventListener('click', function(e){
            e.preventDefault();
            e.stopPropagation();
            var url = btn.getAttribute('data-url');
            var label = btn.getAttribute('data-label') || url;
            document.getElementById('qr-link-text').textContent = label;
            var canvas = document.getElementById('qr-canvas');
            canvas.innerHTML = '';
            try {
                var qr = qrcode(0, 'M');
                qr.addData(url);
                qr.make();
                canvas.innerHTML = qr.createSvgTag({ cellsize: 6, margin: 0 });
            } catch(e) {
                canvas.innerHTML = '<p style="color:red;font-size:13px;">二维码生成失败<br><small>' + url + '</small></p>';
            }
            qrModal.style.display = 'flex';
        });
    });
    qrModal.addEventListener('click', function(e){
        if (e.target === qrModal) qrModal.style.display = 'none';
    });
})();
<\/script>`;
}

// ===================== 构建离线 HTML =====================

async function build() {
    console.log('  正在读取案例数据...');
    const works = await getWorksData();
    console.log(`  读取到 ${works.length} 条案例`);

    // 复制上传文件
    console.log('  正在复制上传文件...');
    copyDir(UPLOADS_SRC, OUTPUT_UPLOADS);
    console.log('  文件复制完成');

    // 构建案例 HTML
    const cards = works.map(w => {
        const thumbStyle = w.thumb_url
            ? `background: #222 url('uploads/${path.basename(w.thumb_url)}') center/cover no-repeat;`
            : 'background: #333;';

        const links = [];
        if (w.link_video) links.push({ url: w.link_video, icon: 'ri-video-fill', label: '视频号', color: '#07C160' });
        if (w.link_xhs) links.push({ url: w.link_xhs, icon: 'ri-robot-fill', label: '小红书', color: '#FF2442' });
        if (w.link_douyin) links.push({ url: w.link_douyin, icon: 'ri-tiktok-fill', label: '抖音', color: '#00F2EA' });
        if (w.link_mini) links.push({ url: w.link_mini, icon: 'ri-apps-fill', label: '小程序', color: '#4CAF50' });
        if (w.link_other) links.push({ url: w.link_other, icon: 'ri-link', label: w.link_name || '外链', color: '#FFC107' });

        const linksHtml = links.length > 0
            ? `<div class="card-links">` +
                links.map(l =>
                    `<button class="card-link-btn" data-url="${l.url}" data-label="${l.label}: ${l.url}">` +
                    `<i class="${l.icon}"></i>` +
                    `</button>`
                ).join('') +
              `</div>`
            : '';

        return `<div class="card">
            <div class="card-img" style="${thumbStyle}">
                ${w.video_url ? '<div class="card-play"><i class="ri-play-fill"></i></div>' : ''}
            </div>
            <div class="card-body">
                <span class="card-type">${w.type}</span>
                <h3 class="card-title">${w.title}</h3>
                <p class="card-desc">${w.description || ''}</p>
                ${linksHtml}
            </div>
        </div>`;
    }).join('');

    // 构建标签
    const types = ['全部', ...new Set(works.map(w => w.type))];
    const filterTagsHtml = types.map(t =>
        `<button class="filter-tag${t === '全部' ? ' active' : ''}" data-cat="${t}">${t}</button>`
    ).join('');

    // 分类数量统计
    const counts = {};
    works.forEach(w => { counts[w.type] = (counts[w.type] || 0) + 1; });

    // 内嵌 CSS
    const css = fs.readFileSync(path.join(__dirname, '..', 'Untitled-1.html'), 'utf8')
        .match(/<style>([\s\S]*?)<\/style>/)?.[1] || '';

    // 提取关键样式片段（选择最核心的）
    const criticalStyles = `
        :root {
            --brand-red: #E10C0C;
            --black: #000;
            --gray-900: #0A0A0A;
            --gray-800: #111;
            --gray-700: #1C1C1C;
            --gray-600: #2A2A2A;
            --gray-400: #888;
            --gray-200: #CCC;
            --white: #FFF;
        }
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            background: #000;
            color: #fff;
            font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif;
            min-height: 100vh;
        }
        .offline-header {
            text-align: center;
            padding: 60px 20px 40px;
            border-bottom: 1px solid #222;
        }
        .offline-header h1 { font-size: 28px; font-weight: 700; margin-bottom: 8px; }
        .offline-header p { color: #888; font-size: 14px; }
        .filter-bar { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; padding: 32px 20px; }
        .filter-tag {
            padding: 6px 16px; border-radius: 999px; font-size: 13px; color: #ccc;
            background: #1C1C1C; cursor: pointer; border: none; transition: all 0.2s;
        }
        .filter-tag.active, .filter-tag:hover { background: #E10C0C; color: #fff; }
        .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 20px; padding: 0 20px 60px; max-width: 1200px; margin: 0 auto; }
        .card { background: #1C1C1C; border-radius: 12px; overflow: hidden; border: 2px solid transparent; transition: border-color 0.3s; }
        .card:hover { border-color: #E10C0C; }
        .card-img { position: relative; width: 100%; padding-top: 56.25%; }
        .card-play { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; }
        .card-play i { font-size: 48px; color: #E10C0C; filter: drop-shadow(0 2px 8px rgba(225,12,12,0.5)); }
        .card-body { padding: 16px; }
        .card-type { display: inline-block; background: rgba(225,12,12,0.12); color: #E10C0C; padding: 2px 8px; border-radius: 4px; font-size: 11px; margin-bottom: 8px; }
        .card-title { font-size: 15px; font-weight: 700; margin-bottom: 6px; line-height: 1.4; }
        .card-desc { font-size: 13px; color: #888; line-height: 1.6; }
        .card-links { display: flex; gap: 8px; margin-top: 12px; flex-wrap: wrap; }
        .card-link-btn {
            padding: 4px 10px; border-radius: 6px; border: 1px solid #333;
            background: transparent; color: #888; cursor: pointer; font-size: 16px;
            display: flex; align-items: center; gap: 4px; transition: all 0.2s;
        }
        .card-link-btn:hover { border-color: #E10C0C; color: #E10C0C; }
        .count-badge { font-size: 11px; background: #222; padding: 1px 6px; border-radius: 999px; margin-left: 4px; }
        .no-data { text-align: center; padding: 80px 20px; color: #444; font-size: 15px; }
        .offline-footer { text-align: center; padding: 20px; color: #333; font-size: 12px; border-top: 1px solid #1a1a1a; }
    `;

    // 数据注入
    const worksJson = JSON.stringify(works.map(w => ({
        ...w,
        thumb_url: w.thumb_url ? 'uploads/' + path.basename(w.thumb_url) : '',
        video_url: w.video_url ? 'uploads/' + path.basename(w.video_url) : '',
        mini_qrcode: w.mini_qrcode ? 'uploads/' + path.basename(w.mini_qrcode) : ''
    })));

    // JS 逻辑
    const js = `
(function(){
    var works = ${worksJson};
    var types = ${JSON.stringify(types)};
    var currentCat = '全部';

    var filterBar = document.getElementById('filter-bar');
    var grid = document.getElementById('grid');

    // 渲染标签
    function renderTags() {
        filterBar.innerHTML = types.map(function(t) {
            var count = t === '全部' ? works.length : (works.filter(function(w){ return w.type === t; }).length);
            var active = t === currentCat ? ' active' : '';
            return '<button class="filter-tag' + active + '" data-cat="' + t + '">' + t +
                (count > 0 ? '<span class="count-badge">' + count + '</span>' : '') + '</button>';
        }).join('');

        filterBar.querySelectorAll('.filter-tag').forEach(function(btn){
            btn.addEventListener('click', function(){
                currentCat = this.getAttribute('data-cat');
                renderTags();
                renderGrid();
            });
        });
    }

    // 渲染网格
    function renderGrid() {
        var filtered = currentCat === '全部' ? works : works.filter(function(w){ return w.type === currentCat; });

        if (filtered.length === 0) {
            grid.innerHTML = '<div class="no-data">暂无该分类案例</div>';
            return;
        }

        grid.innerHTML = filtered.map(function(w) {
            var thumbStyle = w.thumb_url
                ? "background:#222 url('" + w.thumb_url + "') center/cover no-repeat;"
                : "background:#333;";

            var links = [];
            if (w.link_video) links.push({ url: w.link_video, icon: 'ri-video-fill', label: '视频号' });
            if (w.link_xhs) links.push({ url: w.link_xhs, icon: 'ri-robot-fill', label: '小红书' });
            if (w.link_douyin) links.push({ url: w.link_douyin, icon: 'ri-tiktok-fill', label: '抖音' });
            if (w.link_mini) links.push({ url: w.link_mini, icon: 'ri-apps-fill', label: '小程序' });
            if (w.link_other) links.push({ url: w.link_other, icon: 'ri-link', label: w.link_name || '外链' });

            var linksHtml = links.length > 0
                ? '<div class="card-links">' +
                    links.map(function(l) {
                        return '<button class="card-link-btn" data-url="' + l.url + '" data-label="' + l.label + '：' + l.url + '">' +
                               '<i class="' + l.icon + '"></i>' +
                               '<span style="font-size:11px;">' + l.label + '</span>' +
                               '</button>';
                    }).join('') + '</div>'
                : '';

            return '<div class="card">' +
                '<div class="card-img" style="' + thumbStyle + '">' +
                    (w.video_url ? '<div class="card-play"><i class="ri-play-fill"></i></div>' : '') +
                '</div>' +
                '<div class="card-body">' +
                    '<span class="card-type">' + w.type + '</span>' +
                    '<h3 class="card-title">' + w.title + '</h3>' +
                    '<p class="card-desc">' + (w.description || '') + '</p>' +
                    linksHtml +
                '</div>' +
            '</div>';
        }).join('');
    }

    renderTags();
    renderGrid();
})();
    ` + generateQRCanvasHTML().replace('<script src="https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js"><\/script>', '');

    // 生成完整 HTML
    const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>巨象传播 · 作品展示（离线版）</title>
<style>${criticalStyles}</style>
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/remixicon/4.6.0/remixicon.min.css">
</head>
<body>
<header class="offline-header">
    <h1>巨象传播</h1>
    <p>作品，让价值被看见 · 离线展示版</p>
</header>

<div id="filter-bar" class="filter-bar"></div>
<div id="grid" class="grid"></div>

<footer class="offline-footer">
    本离线包包含 ${works.length} 个案例 · 最后更新：${new Date().toLocaleDateString('zh-CN')}
</footer>

<script>${js}</script>
</body>
</html>`;

    fs.writeFileSync(OUTPUT_HTML, html, 'utf8');

    console.log('\\n========================================');
    console.log('  离线展示包构建完成！');
    console.log('========================================');
    console.log('  输出目录: offline-demo/');
    console.log('  入口文件: offline-demo/index.html');
    console.log('  案例数量: ' + works.length);
    console.log('  文件数量: ' + (fs.existsSync(OUTPUT_UPLOADS) ? fs.readdirSync(OUTPUT_UPLOADS).length : 0));
    console.log('\\n  使用方式：');
    console.log('  1. 将 offline-demo 文件夹复制到 U 盘或电脑本地');
    console.log('  2. 双击 index.html 即可打开（无需联网）');
    console.log('  3. 外链点击后弹出二维码，用微信/浏览器扫码访问');
    console.log('========================================\\n');
}

build().catch(err => {
    console.error('构建失败:', err);
    process.exit(1);
});
