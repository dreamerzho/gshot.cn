const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const initSqlJs = require('sql.js');
const QRCode = require('qrcode');

const ROOT = path.resolve(__dirname, '..');
const DB_PATH = path.join(ROOT, 'admin', 'data', 'works.db');
const TEMPLATE_PATH = path.join(ROOT, 'presentation.html');
const OUT_DIR = path.join(ROOT, 'dist', 'presentation');
const ASSET_DIR = path.join(OUT_DIR, 'assets');
const DATA_DIR = path.join(OUT_DIR, 'data');
const CATEGORIES = ['视频影像', '视觉设计', 'IP插画', '内容推文', '互动开发'];
const MAX_PER_CATEGORY = 6;
const PROJECT_LOGO_COUNT = 111;
const MAX_IMAGE_DOWNLOAD_BYTES = 35 * 1024 * 1024;
const MAX_VIDEO_DOWNLOAD_BYTES = 700 * 1024 * 1024;
const LOCAL_ASSET_PREFIXES = ['assets/', 'outputs/', 'admin/uploads/', 'uploads/'];
const SCENE_SLOTS = [
    {
        type: 'H5互动',
        title: '全民裂变 H5',
        text: '面向社交分享与用户裂变传播的 H5 互动案例。',
        thumb: 'assets/site/interactive/h5-fission-preview.jpg',
        qrText: 'https://h5.g-shot.cn/html/q97b032d43d8dc95c02/'
    },
    {
        type: '线上售楼处',
        title: '线上售楼处',
        text: '集看房、咨询、活动于一体的线上售楼体验入口。',
        thumb: 'assets/site/interactive/h5-sales-office-preview.jpg',
        qrText: 'https://h5.g-shot.cn/html/9a85a9c3a98b54ce/'
    },
    {
        type: '小程序',
        title: '滨江建杭上品荟',
        text: '全民营销系统小程序，承接客户推荐、活动报名与积分礼遇。',
        thumb: 'assets/site/interactive/mini-shangpin-preview.jpg',
        qrText: '小程序 AppID: wxf946eecf91319fd1 / pages/h5/h5'
    },
    {
        type: 'AI智能问答',
        title: '共富小程序',
        text: '以共富小程序作为 AI 智能问答与服务入口案例预览。',
        thumb: 'assets/site/interactive/mini-gongfu-preview.jpg',
        qrText: '小程序 AppID: wx1833c91e8b9583b4 / pages/index/index'
    },
    {
        type: 'H5预约',
        title: '来访登记预约系统',
        text: '客户自助预约到访时段，访客信息在线登记与管理。',
        thumb: 'assets/site/interactive/h5-appointment-preview.jpg',
        qrText: 'https://h5.g-shot.cn/html/cba6fb9838b23b8e02/'
    }
];
const BRAND_SLOTS = [
    { name: '三棵树', en: 'SKSHU', logo: 'assets/site/logos/2606/brands-clean/brand-001.png' },
    { name: '财通证券', en: 'CAITONG SECURITIES', logo: 'assets/site/logos/2606/brands-clean/brand-002.png' },
    { name: '惠康', en: 'FICOH', logo: 'assets/site/logos/2606/brands-clean/brand-003.png' },
    { name: '绿城中国', en: 'GREENTOWN CHINA', logo: 'assets/site/logos/2606/brands-clean/brand-004.png' },
    { name: '绿城管理', en: 'GREENTOWN MANAGEMENT', logo: 'assets/site/logos/2606/brands-clean/brand-006.png' },
    { name: '蓝城', en: 'BLUETOWN', logo: 'assets/site/logos/2606/brands-clean/brand-007.png' },
    { name: '万科', en: 'VANKE', logo: 'assets/site/logos/2606/brands-clean/brand-008.png' },
    { name: '滨江集团', en: 'BINJIANG GROUP', logo: 'assets/site/logos/2606/brands-clean/brand-009.png' },
    { name: '建杭置业', en: 'JIANHANG REAL ESTATE', logo: 'assets/site/logos/2606/brands-clean/brand-010.png' },
    { name: '华润置地', en: 'CR LAND', logo: 'assets/site/logos/2606/brands-clean/brand-011.png' },
    { name: '招商蛇口', en: 'CHINA MERCHANTS SHEKOU', logo: 'assets/site/logos/2606/brands-clean/brand-012.png' },
    { name: '建发国际', en: 'C&D INTERNATIONAL', logo: 'assets/site/logos/2606/brands-clean/brand-013.png' },
    { name: '香港置地', en: 'HONGKONG LAND', logo: 'assets/site/logos/2606/brands-clean/brand-014.png' },
    { name: '保亿集团', en: 'BOEE GROUP', logo: 'assets/site/logos/2606/brands-clean/brand-015.png' },
    { name: '保亿置业', en: 'BOEE REAL ESTATE', logo: 'assets/site/logos/2606/brands-clean/brand-016.png' },
    { name: '越秀地产', en: 'YUEXIU PROPERTY', logo: 'assets/site/logos/2606/brands-clean/brand-017.png' },
    { name: '悦享会', en: 'ENJOY CLUB', logo: 'assets/site/logos/2606/brands-clean/brand-018.png' },
    { name: '27度生活美学', en: '27 DEGREE LIFE', logo: 'assets/site/logos/2606/brands-clean/brand-019.png' },
    { name: '金科温州 / 浙沪区域', en: 'JINKE WENZHOU / ZHEHU', logo: 'assets/site/logos/2606/brands-clean/brand-jinke.png' },
    { name: '珑首地产', en: 'LONGSHOU REAL ESTATE', logo: 'assets/site/logos/2606/brands-clean/brand-022.png' },
    { name: '中天美好集团', en: 'ZHONGTIAN MYHOME GROUP', logo: 'assets/site/logos/2606/brands-clean/brand-023.png' },
    { name: '华鸿嘉信', en: 'HUAHONG JIAXIN', logo: 'assets/site/logos/2606/brands-clean/brand-024.png' },
    { name: '北大资源', en: 'PKU RESOURCES', logo: 'assets/site/logos/2606/brands-clean/brand-025.png' },
    { name: '东原地产', en: 'DONGYUAN REAL ESTATE', logo: 'assets/site/logos/2606/brands-clean/brand-026.png' },
    { name: '祥生', en: 'SHINSUN', logo: 'assets/site/logos/2606/brands-clean/brand-027.png' },
    { name: '越秀美好生活', en: 'YUEXIU LIFE', logo: 'assets/site/logos/2606/brands-clean/brand-028.png' },
    { name: '奥克斯地产', en: 'AUX REAL ESTATE', logo: 'assets/site/logos/2606/brands-clean/brand-029.png' },
    { name: '大悦城控股', en: 'GRANDJOY', logo: 'assets/site/logos/2606/brands-clean/brand-030.png' },
    { name: '时代集团', en: 'TIMES GROUP', logo: 'assets/site/logos/2606/brands-clean/brand-031.png' },
    { name: '绿城佳园', en: 'GREENTOWN', logo: 'assets/site/logos/2606/brands-clean/brand-032.png' },
    { name: '青坤投资', en: 'QINGKUN GROUP', logo: 'assets/site/logos/2606/brands-clean/brand-033.png' },
    { name: '左海置地', en: 'ZUOHAI LAND', logo: 'assets/site/logos/2606/brands-clean/brand-034.png' },
    { name: '华发股份', en: 'HUAFA', logo: 'assets/site/logos/2606/brands-clean/brand-035.png' },
    { name: '仁恒置地', en: 'YANLORD LAND', logo: 'assets/site/logos/2606/brands-clean/brand-036.png' },
    { name: '中天美好服务', en: 'ZHONGTIAN MYHOME SERVICE', logo: 'assets/site/logos/2606/brands-clean/brand-037.png' },
    { name: '颐居建设', en: 'YIJU CONSTRUCTION', logo: 'assets/site/logos/2606/brands-clean/brand-038.png' },
    { name: '保利置业', en: 'POLY PROPERTY', logo: 'assets/site/logos/2606/brands-clean/brand-039.png' },
    { name: '中国铁建地产', en: 'CRCC REAL ESTATE', logo: 'assets/site/logos/2606/brands-clean/brand-040.png' },
    { name: '兆丰股份', en: 'ZHAOFENG', logo: 'assets/site/logos/2606/brands-clean/brand-041.png' },
    { name: '金地集团', en: 'GEMDALE', logo: 'assets/site/logos/2606/brands-clean/brand-042.png' },
    { name: '美的置业', en: 'MIDEA REAL ESTATE', logo: 'assets/site/logos/2606/brands-clean/brand-043.png' },
    { name: '新城控股', en: 'SEAZEN', logo: 'assets/site/logos/2606/brands-clean/brand-044.png' }
];

function ensureDir(dir) {
    fs.mkdirSync(dir, { recursive: true });
}

function cleanDir(dir) {
    ensureDir(dir);
    for (const entry of fs.readdirSync(dir)) {
        fs.rmSync(path.join(dir, entry), { recursive: true, force: true, maxRetries: 5, retryDelay: 150 });
    }
}

function safeFilePart(value) {
    return String(value || 'asset')
        .replace(/[<>:"/\\|?*\x00-\x1F]/g, '-')
        .replace(/\s+/g, '-')
        .slice(0, 80) || 'asset';
}

function hashValue(value) {
    return crypto.createHash('sha1').update(String(value || '')).digest('hex').slice(0, 12);
}

function parseJsonArray(value) {
    if (!value) return [];
    try {
        const parsed = typeof value === 'string' ? JSON.parse(value) : value;
        return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
        return [];
    }
}

function normalizeRelativeUrl(value) {
    return String(value || '').replace(/\\/g, '/').replace(/^\/+/, '');
}

function isHttpUrl(value) {
    return /^https?:\/\//i.test(String(value || ''));
}

function isLocalAsset(value) {
    const normalized = normalizeRelativeUrl(value);
    return LOCAL_ASSET_PREFIXES.some(prefix => normalized.startsWith(prefix));
}

function extensionFromUrl(value, fallback = '.bin') {
    try {
        const pathname = isHttpUrl(value) ? new URL(value).pathname : normalizeRelativeUrl(value);
        const ext = path.extname(decodeURIComponent(pathname).split('?')[0]).toLowerCase();
        return ext && ext.length <= 8 ? ext : fallback;
    } catch (_) {
        return fallback;
    }
}

function mimeExt(contentType, fallback) {
    const type = String(contentType || '').split(';')[0].trim().toLowerCase();
    if (type === 'image/jpeg') return '.jpg';
    if (type === 'image/png') return '.png';
    if (type === 'image/webp') return '.webp';
    if (type === 'image/gif') return '.gif';
    if (type === 'video/mp4') return '.mp4';
    if (type === 'video/webm') return '.webm';
    return fallback;
}

function maxDownloadBytes(kind) {
    return kind === 'video' ? MAX_VIDEO_DOWNLOAD_BYTES : MAX_IMAGE_DOWNLOAD_BYTES;
}

function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    let size = bytes;
    let unit = 0;
    while (size >= 1024 && unit < units.length - 1) {
        size /= 1024;
        unit += 1;
    }
    return `${size.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`;
}

async function copyOrDownloadAsset(rawUrl, kind, manifest) {
    const original = String(rawUrl || '').trim();
    if (!original) return { offlineUrl: '', originalUrl: '', status: 'empty' };
    if (manifest[original]) return manifest[original];

    const prefix = kind === 'video' ? 'videos' : (kind === 'qr' ? 'qr' : 'images');
    const fallbackExt = kind === 'video' ? '.mp4' : '.jpg';
    const baseName = `${safeFilePart(kind)}-${hashValue(original)}`;
    const maxBytes = maxDownloadBytes(kind);

    if (isLocalAsset(original)) {
        const normalized = normalizeRelativeUrl(original);
        const sourceCandidates = [
            path.join(ROOT, normalized),
            normalized.startsWith('uploads/') ? path.join(ROOT, 'admin', normalized) : ''
        ].filter(Boolean);
        const source = sourceCandidates.find(candidate => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
        if (source) {
            const ext = path.extname(source) || extensionFromUrl(original, fallbackExt);
            const rel = path.posix.join('assets', prefix, `${baseName}${ext}`);
            const dest = path.join(OUT_DIR, rel);
            ensureDir(path.dirname(dest));
            fs.copyFileSync(source, dest);
            manifest[original] = { offlineUrl: rel, originalUrl: original, status: 'copied' };
            return manifest[original];
        }
    }

    if (isHttpUrl(original)) {
        try {
            const response = await fetch(original, { redirect: 'follow' });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const contentLength = Number(response.headers.get('content-length') || 0);
            if (contentLength > maxBytes) {
                manifest[original] = { offlineUrl: '', originalUrl: original, status: `too-large:${formatBytes(contentLength)}` };
                return manifest[original];
            }
            const arrayBuffer = await response.arrayBuffer();
            if (arrayBuffer.byteLength > maxBytes) {
                manifest[original] = { offlineUrl: '', originalUrl: original, status: `too-large:${formatBytes(arrayBuffer.byteLength)}` };
                return manifest[original];
            }
            const ext = mimeExt(response.headers.get('content-type'), extensionFromUrl(original, fallbackExt));
            const rel = path.posix.join('assets', prefix, `${baseName}${ext}`);
            const dest = path.join(OUT_DIR, rel);
            ensureDir(path.dirname(dest));
            fs.writeFileSync(dest, Buffer.from(arrayBuffer));
            manifest[original] = { offlineUrl: rel, originalUrl: original, status: 'downloaded' };
            return manifest[original];
        } catch (error) {
            manifest[original] = { offlineUrl: '', originalUrl: original, status: `failed:${error.message}` };
            return manifest[original];
        }
    }

    manifest[original] = { offlineUrl: '', originalUrl: original, status: 'unsupported' };
    return manifest[original];
}

function getAsObjects(db, sql, params = []) {
    const stmt = db.prepare(sql);
    if (params.length) stmt.bind(params);
    const rows = [];
    while (stmt.step()) rows.push(stmt.getAsObject());
    stmt.free();
    return rows;
}

function normalizeFeaturedEnabled(value) {
    if (value === true) return 1;
    if (value === false || value === undefined || value === null || value === '') return 0;
    const text = String(value).trim().toLowerCase();
    if (['true', 'yes', 'on', 'featured'].includes(text)) return 1;
    return Number(value) ? 1 : 0;
}

function normalizeFeaturedRank(value) {
    const rank = parseInt(value, 10);
    return rank >= 1 && rank <= 6 ? rank : 0;
}

function getEpochMs(value) {
    const parsed = Date.parse(String(value || ''));
    return Number.isFinite(parsed) ? parsed : 0;
}

function comparePresentationRows(a, b) {
    const af = normalizeFeaturedEnabled(a.featured_enabled);
    const bf = normalizeFeaturedEnabled(b.featured_enabled);
    if (af !== bf) return bf - af;
    const ar = af ? (normalizeFeaturedRank(a.featured_rank) || 99) : 99;
    const br = bf ? (normalizeFeaturedRank(b.featured_rank) || 99) : 99;
    if (ar !== br) return ar - br;
    const scoreDiff = (Number(b.display_score) || Number(b.sort_order) || 0) - (Number(a.display_score) || Number(a.sort_order) || 0);
    if (scoreDiff) return scoreDiff;
    const timeDiff = (getEpochMs(b.published_at) || getEpochMs(b.updated_at) || getEpochMs(b.created_at)) -
        (getEpochMs(a.published_at) || getEpochMs(a.updated_at) || getEpochMs(a.created_at));
    if (timeDiff) return timeDiff;
    return String(a.title || '').localeCompare(String(b.title || ''), 'zh-Hans-CN');
}

function normalizeTags(value) {
    return String(value || '')
        .split(/[,，、\s]+/)
        .map(item => item.trim())
        .filter(Boolean)
        .slice(0, 5);
}

function publicLinkForWork(row) {
    const link = row.link_other || row.link_video || row.link_xhs || row.link_douyin || row.video_url || '';
    return isHttpUrl(link) ? link : '';
}

function classifyCaseKind(row) {
    const tags = normalizeTags(row.tags).join(',');
    if (row.video_url || row.link_video || parseJsonArray(row.media_items).some(item => item && item.type === 'video')) return 'video';
    if (row.source_table === 'de_program' && String(row.source_meta || '').includes('"raw_type":"1"')) return 'h5';
    if (row.source_table === 'de_program' && String(row.source_meta || '').includes('"raw_type":"2"')) return 'mini';
    if (/H5/i.test(tags) || /^https?:\/\/h5\./i.test(row.link_other || '')) return 'h5';
    if (/小程序/.test(tags) || /mini-program-demo\.html/.test(row.link_other || '')) return 'mini';
    return 'image';
}

async function buildQrAsset(text) {
    if (!text) return { offlineUrl: '', originalUrl: '', status: 'empty' };
    const rel = path.posix.join('assets', 'qr', `qr-${hashValue(text)}.svg`);
    const dest = path.join(OUT_DIR, rel);
    ensureDir(path.dirname(dest));
    fs.writeFileSync(dest, await QRCode.toString(text, { type: 'svg', margin: 1, width: 220 }));
    return { offlineUrl: rel, originalUrl: text, status: 'generated' };
}

function cleanPresentationDescription(row) {
    const project = row.project_name && row.project_name !== '待确认' ? row.project_name : '';
    const base = String(row.description || '').trim()
        .replace(/[，,。；; ]*由小程序原案例库迁移。?/g, '')
        .replace(/小程序\/H5案例[，,。；; ]*/g, '互动案例')
        .replace(/公众号推文案例[，,。；; ]*/g, '内容推文案例')
        .replace(/视觉设计案例[，,。；; ]*/g, '视觉设计案例')
        .trim();
    if (base && base !== project) return base;
    if (row.type === '互动开发') return project ? `${project}互动开发案例，适合展示线上体验与转化承接。` : '互动开发案例，适合展示线上体验与转化承接。';
    if (row.type === '视觉设计') return project ? `${project}视觉设计案例，适合展示节点内容和品牌识别。` : '视觉设计案例，适合展示节点内容和品牌识别。';
    if (row.type === 'IP插画') return project ? `${project}IP插画案例，适合展示角色化表达和社交传播资产。` : 'IP插画案例，适合展示角色化表达和社交传播资产。';
    if (row.type === '视频影像') return project ? `${project}视频影像案例，适合展示项目场景、情绪和价值表达。` : '视频影像案例，适合展示项目场景、情绪和价值表达。';
    if (row.type === '内容推文') return project ? `${project}内容推文案例，适合展示公众号与长图文表达。` : '内容推文案例，适合展示公众号与长图文表达。';
    return base || '精选案例展示。';
}

async function buildCase(row, manifest) {
    const mediaItems = parseJsonArray(row.media_items);
    const firstImage = mediaItems.find(item => item && item.type === 'image' && item.url);
    const firstVideo = mediaItems.find(item => item && item.type === 'video' && item.url);
    const thumbSource = row.thumb_url || (firstImage && firstImage.url) || row.poster_url || '';
    const videoSource = row.video_url || row.link_video || (firstVideo && firstVideo.url) || '';
    const link = publicLinkForWork(row);
    const thumbAsset = await copyOrDownloadAsset(thumbSource, 'image', manifest);
    const videoAsset = await copyOrDownloadAsset(videoSource, 'video', manifest);
    const qrText = link && isHttpUrl(link) ? link : '';
    const qrAsset = await buildQrAsset(qrText);

    return {
        id: row.id,
        title: row.title || '',
        category: row.type || '',
        project: row.project_name === '待确认' ? '' : (row.project_name || ''),
        description: cleanPresentationDescription(row),
        tags: normalizeTags(row.tags),
        kind: classifyCaseKind(row),
        thumb: thumbAsset.offlineUrl,
        originalThumb: thumbAsset.originalUrl,
        video: videoAsset.offlineUrl,
        originalVideo: videoAsset.originalUrl,
        link,
        linkName: row.link_name || (link ? '联网查看原链接' : ''),
        qr: qrAsset.offlineUrl,
        assetStatus: {
            thumb: thumbAsset.status,
            video: videoAsset.status,
            qr: qrAsset.status
        }
    };
}

async function buildScene(slot, manifest) {
    const thumbAsset = await copyOrDownloadAsset(slot.thumb, 'image', manifest);
    const qrAsset = await buildQrAsset(slot.qrText);
    return {
        type: slot.type,
        title: slot.title,
        text: slot.text,
        thumb: thumbAsset.offlineUrl,
        originalThumb: thumbAsset.originalUrl,
        qr: qrAsset.offlineUrl,
        qrText: slot.qrText,
        assetStatus: {
            thumb: thumbAsset.status,
            qr: qrAsset.status
        }
    };
}

async function buildBrand(slot, manifest) {
    const logoAsset = await copyOrDownloadAsset(slot.logo, 'image', manifest);
    return {
        name: slot.name,
        en: slot.en,
        logo: logoAsset.offlineUrl,
        originalLogo: logoAsset.originalUrl,
        assetStatus: logoAsset.status
    };
}

async function buildProjectLogos(manifest) {
    const projects = [];
    for (let index = 0; index < PROJECT_LOGO_COUNT; index += 1) {
        const order = String(index + 1).padStart(3, '0');
        const source = `assets/site/logos/2606/projects-clean/project-${order}.png`;
        const logoAsset = await copyOrDownloadAsset(source, 'image', manifest);
        projects.push({
            name: `合作项目 Logo ${order}`,
            logo: logoAsset.offlineUrl,
            originalLogo: logoAsset.originalUrl,
            assetStatus: logoAsset.status
        });
    }
    return projects;
}

async function buildCompanyLogo(manifest) {
    const logoAsset = await copyOrDownloadAsset('assets/site/logo-juxiang-nav.png', 'image', manifest);
    return {
        logo: logoAsset.offlineUrl,
        originalLogo: logoAsset.originalUrl,
        assetStatus: logoAsset.status
    };
}

function buildReadme() {
    return `<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="UTF-8"><title>巨象传播离线介绍包说明</title></head>
<body style="font-family:Arial,'Microsoft YaHei',sans-serif;line-height:1.8;padding:40px;max-width:860px;margin:auto;">
<h1>巨象传播离线介绍包</h1>
<p>打开 <strong>index.html</strong> 即可浏览本地介绍页。公司介绍、服务方法论、精选案例封面、可下载的视频案例、品牌 Logo 和合作项目 Logo 已随包放在本地目录内。</p>
<p>视频案例是离线包的必要内容：导出时会下载到 <strong>assets/videos/</strong>，页面直接播放本地文件；如果视频下载失败，导出流程会报错，避免交付不完整包。</p>
<p>H5、小程序等外部交互入口会保留二维码或文字入口，便于联网后继续访问原页面；这类入口不影响离线介绍页本身打开和讲解。</p>
<p>需要更新内容时，请在后台维护案例后点击后台左侧的“导出本地网页”按钮，重新生成完整离线包。</p>
</body>
</html>
`;
}

function injectData(template, data) {
    const payload = JSON.stringify(data).replace(/</g, '\\u003c');
    return template.replace(
        '<script id="presentation-data" type="application/json"></script>',
        `<script id="presentation-data" type="application/json">${payload}</script>`
    );
}

async function main() {
    if (!fs.existsSync(DB_PATH)) {
        throw new Error(`Missing CMS database: ${DB_PATH}`);
    }
    if (!fs.existsSync(TEMPLATE_PATH)) {
        throw new Error(`Missing presentation template: ${TEMPLATE_PATH}`);
    }

    cleanDir(OUT_DIR);
    ensureDir(ASSET_DIR);
    ensureDir(DATA_DIR);

    const SQL = await initSqlJs();
    const db = new SQL.Database(fs.readFileSync(DB_PATH));
    const rows = getAsObjects(db, 'SELECT * FROM works WHERE enabled = 1').sort(comparePresentationRows);
    const manifest = {};
    const categories = [];

    for (const category of CATEGORIES) {
        const selected = rows.filter(row => row.type === category).slice(0, MAX_PER_CATEGORY);
        const cases = [];
        for (const row of selected) {
            cases.push(await buildCase(row, manifest));
        }
        categories.push({ name: category, cases });
    }

    const missingVideos = categories
        .flatMap(category => category.cases.map(item => ({ category: category.name, item })))
        .filter(({ item }) => item.kind === 'video' && item.originalVideo && !item.video);

    if (missingVideos.length) {
        const details = missingVideos
            .map(({ category, item }) => `${category} / ${item.title || item.id}: ${item.assetStatus.video}`)
            .join('\n');
        throw new Error(`离线包缺少视频文件，已停止导出。请检查以下案例的视频地址或文件大小：\n${details}`);
    }

    const scenes = [];
    for (const slot of SCENE_SLOTS) {
        scenes.push(await buildScene(slot, manifest));
    }
    const brands = [];
    for (const slot of BRAND_SLOTS) {
        brands.push(await buildBrand(slot, manifest));
    }
    const projects = await buildProjectLogos(manifest);
    const companyLogo = await buildCompanyLogo(manifest);

    const data = {
        generatedAt: new Date().toISOString(),
        version: 'presentation-v1',
        maxPerCategory: MAX_PER_CATEGORY,
        company: {
            name: '巨象传播',
            subtitle: '房地产新媒体品牌增长服务商',
            phone: '18612708681',
            email: '172388733@qq.com',
            address: '杭州市拱墅区招商网谷10-1003',
            logo: companyLogo.logo
        },
        scenes,
        brands,
        projects,
        categories,
        assetManifest: manifest
    };

    fs.writeFileSync(path.join(DATA_DIR, 'presentation-data.json'), JSON.stringify(data, null, 2));
    fs.writeFileSync(path.join(OUT_DIR, 'index.html'), injectData(fs.readFileSync(TEMPLATE_PATH, 'utf8'), data));
    fs.writeFileSync(path.join(OUT_DIR, 'README.html'), buildReadme());

    const totalCases = categories.reduce((sum, item) => sum + item.cases.length, 0);
    const videoCases = categories.flatMap(item => item.cases).filter(item => item.kind === 'video');
    console.log(`Built presentation package: ${path.relative(ROOT, OUT_DIR)}`);
    console.log(`Categories: ${categories.map(item => `${item.name}:${item.cases.length}`).join(', ')}`);
    console.log(`Cases: ${totalCases}`);
    console.log(`Offline videos: ${videoCases.filter(item => item.video).length}/${videoCases.length}`);
    console.log(`Project logos: ${projects.filter(item => item.logo).length}/${projects.length}`);
}

main().catch(error => {
    console.error(error);
    process.exit(1);
});
