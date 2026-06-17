const express = require('express');
const cors = require('cors');
const path = require('path');
const initSqlJs = require('sql.js');
const multer = require('multer');
const { randomUUID } = require('crypto');
const fs = require('fs');
const QRCode = require('qrcode');
const { execFile } = require('child_process');
const { ZipArchive } = require('archiver');

// ===== 配置 =====
const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = path.join(__dirname, '..');
const UPLOAD_DIR = path.join(__dirname, 'uploads');
const DB_PATH = path.join(__dirname, 'data', 'works.db');
const PRESENTATION_SCRIPT = path.join(ROOT_DIR, 'tools', 'build_presentation_package.js');
const IMAGE_THUMBNAIL_SCRIPT = path.join(ROOT_DIR, 'tools', 'generate_image_thumbnail.py');
const REMOTE_THUMBNAIL_SCRIPT = path.join(ROOT_DIR, 'tools', 'generate_remote_thumbnails.py');
const PRESENTATION_OUT_DIR = path.join(ROOT_DIR, 'dist', 'presentation');
const PRESENTATION_EXPORT_DIR = path.join(ROOT_DIR, 'dist', 'exports');
const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASS = process.env.ADMIN_PASS || 'gshot2026';
const VIDEO_HOST = 'http://g-shot.oss-cn-hangzhou.aliyuncs.com/';
const WORK_TYPES = ['互动开发', '视觉设计', 'IP插画', '视频影像', '内容推文'];
const DEFAULT_WORK_TYPE = '互动开发';
const LEGACY_TYPE_TO_CATEGORY = new Map([
    ['H5互动', '互动开发'],
    ['H5预约', '互动开发'],
    ['小程序', '互动开发'],
    ['CRM', '互动开发'],
    ['AI搜索GEO', '互动开发'],
    ['开发类', '互动开发'],
    ['品牌战略', '视觉设计'],
    ['活动传播', '视觉设计'],
    ['设计', '视觉设计'],
    ['视觉设计', '视觉设计'],
    ['IP打造', 'IP插画'],
    ['手绘', 'IP插画'],
    ['表情包', 'IP插画'],
    ['IP插画', 'IP插画'],
    ['短视频', '视频影像'],
    ['抖音', '视频影像'],
    ['视频拍摄', '视频影像'],
    ['视频制作', '视频影像'],
    ['公众号运营', '内容推文'],
    ['小红书', '内容推文'],
    ['推文', '内容推文']
]);
const COMMON_TAGS = ['小红书', '抖音', 'H5', 'H5互动', 'H5预约', '小程序', 'CRM', 'AI搜索GEO', '活动', '活动传播', '品牌战略', '公众号运营', 'IP打造', '手绘', '表情包'];
const SOURCE_TABLE_CATEGORY = new Map([
    ['de_program', '互动开发'],
    ['de_video', '视频影像'],
    ['de_ui', '视觉设计'],
    ['de_painting', 'IP插画'],
    ['de_article', '内容推文']
]);
const NOISY_TAGS = new Set([
    '小程序端',
    '小程序码',
    '小程序案例'
]);
const IMAGE_UPLOAD_LIMIT = 10 * 1024 * 1024;
const VIDEO_UPLOAD_LIMIT = 500 * 1024 * 1024;
const IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const VIDEO_MIME_TYPES = new Set(['video/mp4', 'video/webm', 'video/quicktime']);
const PYTHON_BIN = process.env.PYTHON_BIN || 'python';

if (!fs.existsSync(path.dirname(DB_PATH))) {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
}
if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}
if (!fs.existsSync(PRESENTATION_EXPORT_DIR)) {
    fs.mkdirSync(PRESENTATION_EXPORT_DIR, { recursive: true });
}

// ===== 数据库（sql.js 纯 JS 实现）=====
let db;

async function initDb() {
    const SQL = await initSqlJs();

    // 尝试加载已有数据
    if (fs.existsSync(DB_PATH)) {
        const buf = fs.readFileSync(DB_PATH);
        db = new SQL.Database(buf);
    } else {
        db = new SQL.Database();
    }

    db.run(`
        CREATE TABLE IF NOT EXISTS works (
            id          TEXT PRIMARY KEY,
            title       TEXT NOT NULL,
            type        TEXT NOT NULL DEFAULT '品牌战略',
            tags        TEXT DEFAULT '',
            description TEXT DEFAULT '',
            thumb_url   TEXT DEFAULT '',
            video_url   TEXT DEFAULT '',
            media_items TEXT DEFAULT '',
            poster_url  TEXT DEFAULT '',
            link_xhs    TEXT DEFAULT '',
            link_douyin TEXT DEFAULT '',
            link_video  TEXT DEFAULT '',
            link_mini   TEXT DEFAULT '',
            link_other  TEXT DEFAULT '',
            link_name   TEXT DEFAULT '',
            mini_qrcode TEXT DEFAULT '',
            h5_orientation TEXT DEFAULT '',
            project_name TEXT DEFAULT '',
            source_table TEXT DEFAULT '',
            source_id    TEXT DEFAULT '',
            source_meta  TEXT DEFAULT '',
            featured_enabled INTEGER DEFAULT 0,
            featured_rank INTEGER DEFAULT 0,
            published_at TEXT DEFAULT '',
            display_score INTEGER DEFAULT 0,
            sort_order  INTEGER DEFAULT 0,
            enabled     INTEGER DEFAULT 1,
            created_at  TEXT DEFAULT (datetime('now')),
            updated_at  TEXT DEFAULT (datetime('now'))
        )
    `);
    // 迁移：添加 mini_qrcode 列（如果已存在表但没有该列）
    try { db.run('ALTER TABLE works ADD COLUMN tags TEXT DEFAULT \'\''); } catch(e) {}
    try { db.run('ALTER TABLE works ADD COLUMN media_items TEXT DEFAULT \'\''); } catch(e) {}
    try { db.run('ALTER TABLE works ADD COLUMN mini_qrcode TEXT DEFAULT \'\''); } catch(e) {}
    try { db.run('ALTER TABLE works ADD COLUMN h5_orientation TEXT DEFAULT \'\''); } catch(e) {}
    try { db.run('ALTER TABLE works ADD COLUMN project_name TEXT DEFAULT \'\''); } catch(e) {}
    try { db.run('ALTER TABLE works ADD COLUMN source_table TEXT DEFAULT \'\''); } catch(e) {}
    try { db.run('ALTER TABLE works ADD COLUMN source_id TEXT DEFAULT \'\''); } catch(e) {}
    try { db.run('ALTER TABLE works ADD COLUMN source_meta TEXT DEFAULT \'\''); } catch(e) {}
    try { db.run('ALTER TABLE works ADD COLUMN featured_enabled INTEGER DEFAULT 0'); } catch(e) {}
    try { db.run('ALTER TABLE works ADD COLUMN featured_rank INTEGER DEFAULT 0'); } catch(e) {}
    try { db.run('ALTER TABLE works ADD COLUMN published_at TEXT DEFAULT \'\''); } catch(e) {}
    try { db.run('ALTER TABLE works ADD COLUMN display_score INTEGER DEFAULT 0'); } catch(e) {}
    try {
        db.run("UPDATE works SET h5_orientation = 'landscape' WHERE source_table = 'de_program' AND source_id IN ('29', '40') AND (h5_orientation IS NULL OR h5_orientation = '')");
        db.run("UPDATE works SET h5_orientation = 'portrait' WHERE source_table = 'de_program' AND source_id = '39' AND (h5_orientation IS NULL OR h5_orientation = '')");
    } catch(e) {}
    normalizeExistingWorkTypes();
    repairExistingVideoOssUrls();
    refreshExistingDisplayScores();
    db.run('CREATE INDEX IF NOT EXISTS idx_works_type    ON works(type)');
    db.run('CREATE INDEX IF NOT EXISTS idx_works_tags    ON works(tags)');
    db.run('CREATE INDEX IF NOT EXISTS idx_works_enabled ON works(enabled)');
    db.run('CREATE INDEX IF NOT EXISTS idx_works_sort    ON works(sort_order DESC)');
    db.run('CREATE INDEX IF NOT EXISTS idx_works_featured ON works(featured_enabled, featured_rank)');
    db.run('CREATE INDEX IF NOT EXISTS idx_works_display_score ON works(display_score DESC)');
    db.run("CREATE UNIQUE INDEX IF NOT EXISTS idx_works_source ON works(source_table, source_id) WHERE source_table <> '' AND source_id <> ''");
    saveDb();
}

function saveDb() {
    const data = db.export();
    const buf = Buffer.from(data);
    fs.writeFileSync(DB_PATH, buf);
}

function queryAll(sql, params = []) {
    const stmt = db.prepare(sql);
    if (params.length) stmt.bind(params);
    const rows = [];
    while (stmt.step()) rows.push(stmt.getAsObject());
    stmt.free();
    return rows;
}

function queryOne(sql, params = []) {
    const rows = queryAll(sql, params);
    return rows[0] || null;
}

function run(sql, params = []) {
    db.run(sql, params);
    saveDb();
}

function execFileAsync(command, args, options = {}) {
    return new Promise((resolve, reject) => {
        execFile(command, args, { windowsHide: true, ...options }, (error, stdout, stderr) => {
            if (error) {
                error.stdout = stdout;
                error.stderr = stderr;
                reject(error);
                return;
            }
            resolve({ stdout, stderr });
        });
    });
}

function isRemoteUrl(value) {
    return /^https?:\/\//i.test(String(value || '').trim());
}

function getUploadThumbUrl(uploadUrl) {
    const value = String(uploadUrl || '').trim();
    if (!/^\/uploads\/(?!thumbs\/)/i.test(value)) return '';
    return value.replace(/^\/uploads\//i, '/uploads/thumbs/') + '.jpg';
}

async function generateUploadedImageThumbnail(filePath) {
    if (!filePath || !fs.existsSync(filePath) || !fs.existsSync(IMAGE_THUMBNAIL_SCRIPT)) return false;
    try {
        await execFileAsync(PYTHON_BIN, [
            IMAGE_THUMBNAIL_SCRIPT,
            '--source',
            filePath
        ], { cwd: ROOT_DIR, timeout: 60000 });
        return true;
    } catch (err) {
        console.warn('[thumb] local thumbnail failed:', err.message);
        return false;
    }
}

function workHasRemoteImageRefs(data) {
    if (!data) return false;
    if (isRemoteUrl(data.thumb_url) || isRemoteUrl(data.poster_url)) return true;
    const raw = data.media_items || '';
    if (!raw) return false;
    try {
        const items = typeof raw === 'string' ? JSON.parse(raw) : raw;
        return Array.isArray(items) && items.some(item => item && item.type === 'image' && isRemoteUrl(item.url));
    } catch (e) {
        return false;
    }
}

let remoteThumbRefreshRunning = false;
let remoteThumbRefreshQueued = false;

function scheduleRemoteThumbnailRefresh(reason = 'work-save') {
    if (!fs.existsSync(REMOTE_THUMBNAIL_SCRIPT)) return;
    if (remoteThumbRefreshRunning) {
        remoteThumbRefreshQueued = true;
        return;
    }
    remoteThumbRefreshRunning = true;
    execFile(PYTHON_BIN, [REMOTE_THUMBNAIL_SCRIPT], {
        cwd: ROOT_DIR,
        windowsHide: true,
        timeout: 180000
    }, (error, stdout, stderr) => {
        remoteThumbRefreshRunning = false;
        if (error) {
            console.warn('[thumb] remote thumbnail refresh failed:', error.message);
            if (stderr) console.warn('[thumb] remote stderr:', String(stderr).slice(0, 500));
        } else {
            const line = String(stdout || '').replace(/\s+/g, ' ').trim();
            console.log('[thumb] remote thumbnail refresh complete:', reason, line.slice(0, 500));
        }
        if (remoteThumbRefreshQueued) {
            remoteThumbRefreshQueued = false;
            scheduleRemoteThumbnailRefresh('queued');
        }
    });
}

function formatExportStamp(date = new Date()) {
    const pad = n => String(n).padStart(2, '0');
    return [
        date.getFullYear(),
        pad(date.getMonth() + 1),
        pad(date.getDate()),
        '-',
        pad(date.getHours()),
        pad(date.getMinutes()),
        pad(date.getSeconds())
    ].join('');
}

function buildPresentationPackage() {
    return new Promise((resolve, reject) => {
        execFile(
            process.execPath,
            [PRESENTATION_SCRIPT],
            {
                cwd: ROOT_DIR,
                windowsHide: true,
                timeout: 5 * 60 * 1000,
                maxBuffer: 10 * 1024 * 1024
            },
            (error, stdout, stderr) => {
                if (error) {
                    const detail = String(stderr || stdout || error.message || '').trim();
                    reject(new Error(detail || '离线网页生成失败'));
                    return;
                }
                resolve({ stdout: String(stdout || ''), stderr: String(stderr || '') });
            }
        );
    });
}

function zipDirectory(sourceDir, zipPath) {
    return new Promise((resolve, reject) => {
        const output = fs.createWriteStream(zipPath);
        const archive = new ZipArchive({ zlib: { level: 9 } });
        let settled = false;

        function done(err) {
            if (settled) return;
            settled = true;
            if (err) reject(err);
            else resolve();
        }

        output.on('close', () => done());
        output.on('error', done);
        archive.on('error', done);
        archive.pipe(output);
        archive.directory(sourceDir, false);
        archive.finalize().catch(done);
    });
}

function toText(value, max = 4000) {
    if (value === undefined || value === null) return '';
    return String(value).replace(/\0/g, '').slice(0, max);
}

function splitTags(value) {
    return toText(value, 4000)
        .split(/[,，、\s]+/)
        .map(tag => tag.trim())
        .filter(Boolean);
}

function uniqueTags(values) {
    const tags = [];
    values.flatMap(splitTags).forEach(tag => {
        let normalized = toText(tag, 100).trim();
        if (/^h5$/i.test(normalized)) normalized = 'H5';
        if (!normalized) return;
        if (NOISY_TAGS.has(normalized) || NOISY_TAGS.has(normalized.toLowerCase())) return;
        const exists = tags.some(existing => String(existing || '').toLowerCase() === normalized.toLowerCase());
        if (!exists) tags.push(normalized);
    });
    return tags;
}

function tagsFromSourceMeta(value) {
    const text = toText(value, 20000);
    if (!text) return [];
    try {
        const meta = JSON.parse(text);
        const rawType = toText(meta.raw_type || meta.type, 20);
        const tags = [meta.raw_label, meta.label];
        if (rawType === '1') tags.push('H5');
        if (rawType === '2') tags.push('小程序');
        return tags;
    } catch (e) {
        return [];
    }
}

function normalizeWorkTypeAndTags(typeValue, tagsValue, sourceMetaValue) {
    const rawType = toText(typeValue, 100).trim();
    let nextType = WORK_TYPES.includes(rawType) ? rawType : (LEGACY_TYPE_TO_CATEGORY.get(rawType) || DEFAULT_WORK_TYPE);
    try {
        const meta = JSON.parse(toText(sourceMetaValue, 20000));
        const sourceTable = toText(meta.source_table || meta.table || meta.source, 80);
        if (SOURCE_TABLE_CATEGORY.has(sourceTable)) {
            nextType = SOURCE_TABLE_CATEGORY.get(sourceTable);
        }
    } catch (e) {}
    const tags = uniqueTags([
        tagsValue,
        WORK_TYPES.includes(rawType) ? '' : rawType,
        tagsFromSourceMeta(sourceMetaValue).join(',')
    ]);
    if (!tags.length) {
        tags.push(nextType);
    }
    return { type: nextType, tags: tags.join(', ') };
}

function normalizeWorkType(value) {
    return normalizeWorkTypeAndTags(value, '', '').type;
}

function normalizeExistingWorkTypes() {
    const rows = queryAll('SELECT id, type, tags, source_meta FROM works');
    rows.forEach(row => {
        const normalized = normalizeWorkTypeAndTags(row.type, row.tags, row.source_meta);
        if (normalized.type !== row.type || normalized.tags !== (row.tags || '')) {
            db.run('UPDATE works SET type = ?, tags = ? WHERE id = ?', [normalized.type, normalized.tags, row.id]);
        }
    });
}

function videoOssUrlFromRaw(rawVideo) {
    const raw = toText(rawVideo, 1000).replace(/\s+/g, ' ').trim();
    if (!raw || raw === '333333') return '';
    if (!/^https?:\/\//i.test(raw) && /[:<>"']/.test(raw)) return '';
    const url = /^https?:\/\//i.test(raw) ? raw : VIDEO_HOST + raw.replace(/^\/+/, '');
    return encodeURI(url);
}

function repairExistingVideoOssUrls() {
    const rows = queryAll("SELECT id, video_url, source_meta FROM works WHERE source_table = 'de_video'");
    rows.forEach(row => {
        if (toText(row.video_url, 2000).trim()) return;
        let meta = {};
        try {
            meta = JSON.parse(toText(row.source_meta, 20000));
        } catch (e) {
            meta = {};
        }
        const nextUrl = videoOssUrlFromRaw(meta.raw_video || meta.video || '');
        if (nextUrl) {
            db.run('UPDATE works SET video_url = ?, updated_at = datetime(\'now\') WHERE id = ?', [nextUrl, row.id]);
        }
    });
}

function normalizeOrientation(value) {
    return value === 'landscape' ? 'landscape' : (value === 'portrait' ? 'portrait' : '');
}

function normalizeEnabled(value, fallback = 1) {
    if (value === undefined || value === null || value === '') return fallback ? 1 : 0;
    return Number(value) ? 1 : 0;
}

function normalizeFeaturedEnabled(value, fallback = 0) {
    if (value === undefined || value === null || value === '') return fallback ? 1 : 0;
    if (typeof value === 'boolean') return value ? 1 : 0;
    const text = String(value).trim().toLowerCase();
    if (['true', 'yes', 'on', 'featured'].includes(text)) return 1;
    return Number(value) ? 1 : 0;
}

function normalizeFeaturedRank(value) {
    const rank = parseInt(value, 10);
    return rank >= 1 && rank <= 6 ? rank : 0;
}

function normalizePublishedAt(value) {
    const text = toText(value, 32).trim();
    if (!text) return '';
    const parsed = Date.parse(text);
    if (!Number.isFinite(parsed)) return '';
    return text.slice(0, 10);
}

function getEpochMs(value) {
    const parsed = Date.parse(toText(value, 64));
    return Number.isFinite(parsed) ? parsed : 0;
}

function workHasMedia(row) {
    return !!(
        toText(row.thumb_url || row.thumb, 2000).trim() ||
        toText(row.video_url || row.videoUrl, 2000).trim() ||
        toText(row.poster_url, 2000).trim() ||
        toText(row.media_items, 20000).trim()
    );
}

function workHasLink(row) {
    return !!(
        toText(row.link_xhs, 2000).trim() ||
        toText(row.link_douyin, 2000).trim() ||
        toText(row.link_video, 2000).trim() ||
        toText(row.link_mini, 2000).trim() ||
        toText(row.link_other, 2000).trim() ||
        toText(row.video_url || row.videoUrl, 2000).trim()
    );
}

function calculateDisplayScore(row) {
    const featured = normalizeFeaturedEnabled(row.featured_enabled, 0);
    const rank = normalizeFeaturedRank(row.featured_rank);
    const manual = parseInt(row.sort_order, 10) || 0;
    const sourceTime = getEpochMs(row.published_at) || getEpochMs(row.updated_at) || getEpochMs(row.created_at);
    const ageDays = sourceTime ? Math.max(0, Math.floor((Date.now() - sourceTime) / 86400000)) : 365;
    const recencyScore = Math.max(0, 365 - Math.min(ageDays, 365));
    let score = manual + recencyScore;
    if (featured) score += 100000;
    if (featured && rank) score += 7000 - rank * 1000;
    else if (featured) score += 500;
    if (workHasMedia(row)) score += 80;
    if (workHasLink(row)) score += 50;
    if (toText(row.project_name, 300).trim()) score += 30;
    if (toText(row.description, 8000).trim()) score += 10;
    return score;
}

function hydrateWorkRow(row) {
    if (!row) return row;
    const copy = { ...row };
    copy.featured_enabled = normalizeFeaturedEnabled(copy.featured_enabled, 0);
    copy.featured_rank = normalizeFeaturedRank(copy.featured_rank);
    copy.sort_order = parseInt(copy.sort_order, 10) || 0;
    copy.enabled = normalizeEnabled(copy.enabled, 1);
    copy.display_score = calculateDisplayScore(copy);
    return copy;
}

function compareWorkRows(a, b) {
    const fa = normalizeFeaturedEnabled(a.featured_enabled, 0);
    const fb = normalizeFeaturedEnabled(b.featured_enabled, 0);
    if (fa !== fb) return fb - fa;
    const ra = fa ? (normalizeFeaturedRank(a.featured_rank) || 99) : 99;
    const rb = fb ? (normalizeFeaturedRank(b.featured_rank) || 99) : 99;
    if (ra !== rb) return ra - rb;
    const scoreDiff = (Number(b.display_score) || 0) - (Number(a.display_score) || 0);
    if (scoreDiff) return scoreDiff;
    const dateDiff = (getEpochMs(b.published_at) || getEpochMs(b.updated_at) || getEpochMs(b.created_at)) -
        (getEpochMs(a.published_at) || getEpochMs(a.updated_at) || getEpochMs(a.created_at));
    if (dateDiff) return dateDiff;
    return String(a.title || '').localeCompare(String(b.title || ''), 'zh-Hans-CN');
}

function sortWorksForResponse(rows, query = {}) {
    const hydrated = rows.map(hydrateWorkRow);
    const type = toText(query.type, 100).trim();
    if (type && type !== '全部') return hydrated.sort(compareWorkRows);

    const byType = new Map();
    hydrated.forEach(row => {
        if (!byType.has(row.type)) byType.set(row.type, []);
        byType.get(row.type).push(row);
    });
    byType.forEach(list => list.sort(compareWorkRows));

    const ordered = [];
    const seenIds = new Set();
    WORK_TYPES.forEach(typeName => {
        (byType.get(typeName) || []).forEach(row => {
            ordered.push(row);
            seenIds.add(row.id);
        });
    });
    const rest = hydrated.filter(row => !seenIds.has(row.id)).sort(compareWorkRows);
    return ordered.concat(rest);
}

function refreshExistingDisplayScores() {
    const rows = queryAll('SELECT * FROM works');
    rows.forEach(row => {
        const nextScore = calculateDisplayScore(row);
        if (Number(row.display_score) !== nextScore) {
            db.run('UPDATE works SET display_score = ? WHERE id = ?', [nextScore, row.id]);
        }
    });
}

function normalizeSourceMeta(value) {
    const text = toText(value, 20000);
    if (!text) return '';
    try {
        JSON.parse(text);
        return text;
    } catch (e) {
        return JSON.stringify({ raw_text: text });
    }
}

function normalizeMediaUrl(value) {
    const url = toText(value, 2000).trim();
    if (!url) return '';
    if (/^https?:\/\//i.test(url)) return url;
    if (/^(\/|assets\/|outputs\/|\.\.?\/)/i.test(url)) return url;
    return '';
}

function normalizeMediaItems(value) {
    let items = [];
    if (Array.isArray(value)) {
        items = value;
    } else {
        const text = toText(value, 50000).trim();
        if (!text) return '';
        try {
            items = JSON.parse(text);
        } catch (e) {
            return '';
        }
    }
    if (!Array.isArray(items)) return '';
    const normalized = [];
    items.slice(0, 30).forEach(item => {
        if (!item || typeof item !== 'object') return;
        const type = item.type === 'video' ? 'video' : (item.type === 'image' ? 'image' : '');
        const url = normalizeMediaUrl(item.url);
        if (!type || !url) return;
        normalized.push({
            type,
            url,
            title: toText(item.title, 160).trim(),
            caption: toText(item.caption, 500).trim()
        });
    });
    return normalized.length ? JSON.stringify(normalized) : '';
}

function normalizeWorkInput(body, existing = {}) {
    const data = { ...existing };
    const textFields = [
        'title', 'description', 'thumb_url', 'video_url', 'poster_url',
        'link_xhs', 'link_douyin', 'link_video', 'link_mini', 'link_other', 'link_name',
        'mini_qrcode', 'project_name', 'source_table', 'source_id', 'tags', 'published_at'
    ];
    textFields.forEach(field => {
        if (Object.prototype.hasOwnProperty.call(body, field)) {
            data[field] = toText(body[field], field === 'description' ? 8000 : 2000).trim();
        }
    });
    if (Object.prototype.hasOwnProperty.call(body, 'media_items')) data.media_items = normalizeMediaItems(body.media_items);
    if (Object.prototype.hasOwnProperty.call(body, 'source_meta')) data.source_meta = normalizeSourceMeta(body.source_meta);
    if (Object.prototype.hasOwnProperty.call(body, 'type')) data.type = toText(body.type, 100).trim();
    if (Object.prototype.hasOwnProperty.call(body, 'type') || Object.prototype.hasOwnProperty.call(body, 'tags') || Object.prototype.hasOwnProperty.call(body, 'source_meta')) {
        const normalized = normalizeWorkTypeAndTags(data.type, data.tags, data.source_meta);
        data.type = normalized.type;
        data.tags = normalized.tags;
    }
    if (Object.prototype.hasOwnProperty.call(body, 'h5_orientation')) data.h5_orientation = normalizeOrientation(body.h5_orientation);
    if (Object.prototype.hasOwnProperty.call(body, 'sort_order')) data.sort_order = parseInt(body.sort_order, 10) || 0;
    if (Object.prototype.hasOwnProperty.call(body, 'enabled')) data.enabled = normalizeEnabled(body.enabled, data.enabled);
    if (Object.prototype.hasOwnProperty.call(body, 'featured_enabled')) data.featured_enabled = normalizeFeaturedEnabled(body.featured_enabled, data.featured_enabled);
    if (Object.prototype.hasOwnProperty.call(body, 'featured_rank')) data.featured_rank = normalizeFeaturedRank(body.featured_rank);
    if (Object.prototype.hasOwnProperty.call(body, 'published_at')) data.published_at = normalizePublishedAt(body.published_at);
    if (!normalizeFeaturedEnabled(data.featured_enabled, 0)) data.featured_rank = 0;
    if (!data.type) data.type = DEFAULT_WORK_TYPE;
    if (data.enabled === undefined || data.enabled === null) data.enabled = 1;
    if (data.featured_enabled === undefined || data.featured_enabled === null) data.featured_enabled = 0;
    if (data.featured_rank === undefined || data.featured_rank === null) data.featured_rank = 0;
    data.display_score = calculateDisplayScore(data);
    return data;
}

function buildWorksQuery(query, adminMode = false) {
    const where = [];
    const params = [];

    if (!adminMode) {
        where.push('enabled = 1');
    } else if (query.enabled !== undefined && query.enabled !== '' && query.enabled !== 'all') {
        where.push('enabled = ?');
        params.push(Number(query.enabled) ? 1 : 0);
    }
    if (query.type && query.type !== '全部') {
        where.push('type = ?');
        params.push(toText(query.type, 100));
    }
    if (query.project_name) {
        where.push('project_name LIKE ?');
        params.push(`%${toText(query.project_name, 200)}%`);
    }
    if (query.source_table) {
        where.push('source_table = ?');
        params.push(toText(query.source_table, 100));
    }
    if (query.tag) {
        where.push('tags LIKE ?');
        params.push(`%${toText(query.tag, 100)}%`);
    }
    if (query.migrated === '1') {
        where.push("(source_table <> '' OR source_id <> '' OR source_meta <> '')");
    }
    if (query.q) {
        const q = `%${toText(query.q, 200)}%`;
        where.push('(title LIKE ? OR description LIKE ? OR project_name LIKE ? OR source_table LIKE ? OR source_id LIKE ? OR tags LIKE ?)');
        params.push(q, q, q, q, q, q);
    }
    if (query.missing === 'cover') {
        where.push("(thumb_url IS NULL OR thumb_url = '') AND (media_items IS NULL OR media_items NOT LIKE '%\"type\":\"image\"%')");
    } else if (query.missing === 'project') {
        where.push("(project_name IS NULL OR project_name = '')");
    } else if (query.missing === 'link') {
        where.push("(link_xhs IS NULL OR link_xhs = '') AND (link_douyin IS NULL OR link_douyin = '') AND (link_video IS NULL OR link_video = '') AND (link_mini IS NULL OR link_mini = '') AND (link_other IS NULL OR link_other = '') AND (video_url IS NULL OR video_url = '') AND (media_items IS NULL OR media_items = '')");
    }

    return {
        sql: `SELECT * FROM works${where.length ? ` WHERE ${where.join(' AND ')}` : ''}`,
        params
    };
}

// ===== 文件上传 =====
const storage = multer.diskStorage({
    destination(req, file, cb) { cb(null, UPLOAD_DIR); },
    filename(req, file, cb) {
        const ext = path.extname(file.originalname);
        cb(null, `${randomUUID()}${ext}`);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: VIDEO_UPLOAD_LIMIT },
    fileFilter(req, file, cb) {
        if (IMAGE_MIME_TYPES.has(file.mimetype) || VIDEO_MIME_TYPES.has(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('TYPE_NOT_ALLOWED'));
        }
    }
});

// ===== Express =====
const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// 统一错误处理
app.use((err, req, res, next) => {
    if (err && err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ error: '文件大小超出限制（最大 500MB）' });
    }
    if (err && err.message === 'TYPE_NOT_ALLOWED') {
        return res.status(415).json({
            error: '不支持的文件类型，请上传图片（JPG/PNG/WebP/GIF）或视频（MP4/WebM）'
        });
    }
    next(err);
});

app.get('/api/qrcode.svg', async (req, res, next) => {
    try {
        const text = String(req.query.text || '').trim();
        if (!text) return res.status(400).json({ error: 'TEXT_REQUIRED' });
        if (Buffer.byteLength(text, 'utf8') > 2048) {
            return res.status(413).json({ error: 'TEXT_TOO_LONG' });
        }
        const svg = await QRCode.toString(text, {
            type: 'svg',
            errorCorrectionLevel: 'M',
            margin: 1,
            color: {
                dark: '#050505',
                light: '#FFFFFF'
            }
        });
        res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        res.send(svg);
    } catch (err) {
        next(err);
    }
});

// Basic Auth
function requireAdmin(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Basic ')) {
        res.setHeader('WWW-Authenticate', 'Basic realm="G-SHOT CMS Admin"');
        return res.status(401).send('需要登录');
    }
    const base64 = authHeader.slice(6);
    const decoded = Buffer.from(base64, 'base64').toString();
    const colon = decoded.indexOf(':');
    const user = decoded.slice(0, colon);
    const pass = decoded.slice(colon + 1);
    if (user !== ADMIN_USER || pass !== ADMIN_PASS) {
        res.setHeader('WWW-Authenticate', 'Basic realm="G-SHOT CMS Admin"');
        return res.status(401).send('用户名或密码错误');
    }
    next();
}

app.use('/uploads', express.static(UPLOAD_DIR));

// ============================================================
// 公开 API
// ============================================================
app.get('/api/works', (req, res) => {
    const { sql, params } = buildWorksQuery(req.query, false);
    const rows = sortWorksForResponse(queryAll(sql, params), req.query);
    res.json({ works: rows, total: rows.length });
});

app.get('/api/works/:id', (req, res) => {
    const row = queryOne('SELECT * FROM works WHERE id = ?', [req.params.id]);
    if (!row) return res.status(404).json({ error: '案例不存在' });
    res.json(hydrateWorkRow(row));
});

// ============================================================
// 后台管理 API（需登录）
// ============================================================
app.post('/api/upload', requireAdmin, upload.single('file'), async (req, res) => {
    if (!req.file) return res.status(400).json({ error: '未上传文件' });
    const isImage = IMAGE_MIME_TYPES.has(req.file.mimetype);
    const maxSize = isImage ? IMAGE_UPLOAD_LIMIT : VIDEO_UPLOAD_LIMIT;
    if (req.file.size > maxSize) {
        try { fs.unlinkSync(req.file.path); } catch (e) {}
        return res.status(413).json({ error: isImage ? 'IMAGE_TOO_LARGE' : 'FILE_TOO_LARGE' });
    }
    const url = `/uploads/${req.file.filename}`;
    let thumbUrl = '';
    if (isImage) {
        const ok = await generateUploadedImageThumbnail(req.file.path);
        if (ok) thumbUrl = getUploadThumbUrl(url);
    }
    res.json({ url, thumb_url: thumbUrl, thumbnail_url: thumbUrl, filename: req.file.originalname, size: req.file.size });
});

app.get('/api/admin/works', requireAdmin, (req, res) => {
    const { sql, params } = buildWorksQuery(req.query, true);
    const rows = sortWorksForResponse(queryAll(sql, params), req.query);
    res.json({ works: rows, total: rows.length, types: WORK_TYPES, commonTags: COMMON_TAGS });
});

app.post('/api/works', requireAdmin, (req, res) => {
    const data = normalizeWorkInput(req.body);

    if (!data.title) {
        return res.status(400).json({ error: '标题不能为空' });
    }

    const title = data.title;
    const type = data.type;
    const description = data.description || '';
    const id = randomUUID();
    run(`
        INSERT INTO works (id, title, type, tags, description, thumb_url, video_url, media_items, poster_url,
            link_xhs, link_douyin, link_video, link_mini, link_other, link_name,
            mini_qrcode, h5_orientation, project_name, source_table, source_id, source_meta,
            featured_enabled, featured_rank, published_at, display_score, sort_order, enabled)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
        id, title.trim(), type || DEFAULT_WORK_TYPE, data.tags || '', description || '',
        data.thumb_url || '', data.video_url || '', data.media_items || '', data.poster_url || '',
        data.link_xhs || '', data.link_douyin || '', data.link_video || '', data.link_mini || '',
        data.link_other || '', data.link_name || '',
        data.mini_qrcode || '', data.h5_orientation || '',
        data.project_name || '', data.source_table || '', data.source_id || '', data.source_meta || '',
        data.featured_enabled || 0, data.featured_rank || 0, data.published_at || '', data.display_score || 0,
        data.sort_order || 0,
        data.enabled
    ]);
    if (workHasRemoteImageRefs(data)) scheduleRemoteThumbnailRefresh('create-work');

    res.status(201).json(hydrateWorkRow(queryOne('SELECT * FROM works WHERE id = ?', [id])));
});

app.put('/api/works/:id', requireAdmin, (req, res) => {
    const existing = queryOne('SELECT * FROM works WHERE id = ?', [req.params.id]);
    if (!existing) return res.status(404).json({ error: '案例不存在' });

    const fields = [
        'title', 'type', 'tags', 'description',
        'thumb_url', 'video_url', 'media_items', 'poster_url',
        'link_xhs', 'link_douyin', 'link_video', 'link_mini', 'link_other', 'link_name',
        'mini_qrcode', 'h5_orientation', 'project_name', 'source_table', 'source_id', 'source_meta',
        'featured_enabled', 'featured_rank', 'published_at', 'display_score', 'sort_order', 'enabled'
    ];

    const data = normalizeWorkInput(req.body, existing);
    data.id = req.params.id;
    if (!data.title) return res.status(400).json({ error: '鏍囬涓嶈兘涓虹┖' });

    const sets = fields.map(f => `${f} = ?`).join(', ');
    const values = fields.map(f => data[f] ?? '');
    run(`UPDATE works SET ${sets}, updated_at = datetime('now') WHERE id = ?`, [...values, data.id]);
    if (workHasRemoteImageRefs(data)) scheduleRemoteThumbnailRefresh('update-work');

    res.json(hydrateWorkRow(queryOne('SELECT * FROM works WHERE id = ?', [data.id])));
});

app.delete('/api/works/:id', requireAdmin, (req, res) => {
    const existing = queryOne('SELECT id FROM works WHERE id = ?', [req.params.id]);
    if (!existing) return res.status(404).json({ error: '案例不存在' });
    run('DELETE FROM works WHERE id = ?', [req.params.id]);
    res.json({ success: true });
});

app.post('/api/works/batch-delete', requireAdmin, (req, res) => {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({ error: '未提供 ID 列表' });
    }
    const placeholders = ids.map(() => '?').join(',');
    run(`DELETE FROM works WHERE id IN (${placeholders})`, ids);
    res.json({ success: true, deleted: ids.length });
});

app.get('/api/stats', requireAdmin, (req, res) => {
    const total = queryOne('SELECT COUNT(*) as n FROM works WHERE enabled=1').n;
    const byType = queryAll(
        'SELECT type, COUNT(*) as n FROM works WHERE enabled=1 GROUP BY type ORDER BY n DESC'
    );
    res.json({ total, byType });
});

app.post('/api/admin/export/presentation', requireAdmin, async (req, res) => {
    try {
        await buildPresentationPackage();
        if (!fs.existsSync(PRESENTATION_OUT_DIR)) {
            return res.status(500).json({ error: '离线网页目录不存在' });
        }

        const filename = `gshot-presentation-offline-${formatExportStamp()}.zip`;
        const zipPath = path.join(PRESENTATION_EXPORT_DIR, filename);
        await zipDirectory(PRESENTATION_OUT_DIR, zipPath);

        res.json({
            success: true,
            filename,
            downloadUrl: `/api/admin/export/presentation/download/${encodeURIComponent(filename)}`
        });
    } catch (error) {
        res.status(500).json({ error: error.message || '离线网页导出失败' });
    }
});

app.get('/api/admin/export/presentation/download/:filename', requireAdmin, (req, res) => {
    const filename = path.basename(String(req.params.filename || ''));
    if (!filename || !filename.endsWith('.zip')) {
        return res.status(400).json({ error: '导出文件名无效' });
    }
    const filePath = path.join(PRESENTATION_EXPORT_DIR, filename);
    if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
        return res.status(404).json({ error: '导出文件不存在' });
    }
    res.download(filePath, filename);
});

// 管理后台页面（已受 Basic Auth 保护）
app.use('/admin', requireAdmin, express.static(path.join(__dirname)));

// 官网最终入口。避免 express.static 默认把旧 index.html 当成首页。
app.get('/', (req, res) => {
    res.redirect(302, '/index.html');
});

// 主站页面（与 API 同源，无跨域问题）
app.use(express.static(path.join(__dirname, '..'), { index: false }));

// ============================================================
// 启动
// ============================================================
// Catch route errors, including upload size/type errors from multer.
app.use((err, req, res, next) => {
    if (err && err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ error: 'FILE_TOO_LARGE' });
    }
    if (err && err.message === 'TYPE_NOT_ALLOWED') {
        return res.status(415).json({ error: 'TYPE_NOT_ALLOWED' });
    }
    console.error(err);
    res.status(500).json({ error: 'SERVER_ERROR' });
});

initDb().then(() => {
    app.listen(PORT, () => {
        console.log(`\n  巨象传播 CMS 已启动`);
        console.log(`  管理后台:  http://localhost:${PORT}/admin/`);
        console.log(`  作品 API:  http://localhost:${PORT}/api/works`);
        console.log(`  用户名:    ${ADMIN_USER}`);
        console.log(`  数据库:    ${DB_PATH}\n`);
    });
}).catch(err => {
    console.error('数据库初始化失败:', err);
    process.exit(1);
});
