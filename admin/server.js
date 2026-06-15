const express = require('express');
const cors = require('cors');
const path = require('path');
const initSqlJs = require('sql.js');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const QRCode = require('qrcode');

// ===== 配置 =====
const PORT = Number(process.env.PORT) || 3000;
const UPLOAD_DIR = path.join(__dirname, 'uploads');
const DB_PATH = path.join(__dirname, 'data', 'works.db');
const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASS = process.env.ADMIN_PASS || 'gshot2026';
const WORK_TYPES = ['互动开发', '视觉设计', 'IP插画', '视频影像', '内容推文'];
const DEFAULT_WORK_TYPE = WORK_TYPES[0];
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
const IMAGE_UPLOAD_LIMIT = 10 * 1024 * 1024;
const VIDEO_UPLOAD_LIMIT = 500 * 1024 * 1024;
const IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const VIDEO_MIME_TYPES = new Set(['video/mp4', 'video/webm', 'video/quicktime']);

if (!fs.existsSync(path.dirname(DB_PATH))) {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
}
if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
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
    try {
        db.run("UPDATE works SET h5_orientation = 'landscape' WHERE source_table = 'de_program' AND source_id IN ('29', '40') AND (h5_orientation IS NULL OR h5_orientation = '')");
        db.run("UPDATE works SET h5_orientation = 'portrait' WHERE source_table = 'de_program' AND source_id = '39' AND (h5_orientation IS NULL OR h5_orientation = '')");
    } catch(e) {}
    normalizeExistingWorkTypes();
    db.run('CREATE INDEX IF NOT EXISTS idx_works_type    ON works(type)');
    db.run('CREATE INDEX IF NOT EXISTS idx_works_tags    ON works(tags)');
    db.run('CREATE INDEX IF NOT EXISTS idx_works_enabled ON works(enabled)');
    db.run('CREATE INDEX IF NOT EXISTS idx_works_sort    ON works(sort_order DESC)');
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
        if (!tags.includes(tag)) tags.push(tag);
    });
    return tags;
}

function tagsFromSourceMeta(value) {
    const text = toText(value, 20000);
    if (!text) return [];
    try {
        const meta = JSON.parse(text);
        return [meta.raw_label, meta.label, meta.raw_type === '1' ? 'H5' : '', meta.raw_type === '2' ? '小程序' : ''];
    } catch (e) {
        return [];
    }
}

function normalizeWorkTypeAndTags(typeValue, tagsValue, sourceMetaValue) {
    const rawType = toText(typeValue, 100).trim();
    const nextType = WORK_TYPES.includes(rawType) ? rawType : (LEGACY_TYPE_TO_CATEGORY.get(rawType) || DEFAULT_WORK_TYPE);
    const tags = uniqueTags([
        tagsValue,
        WORK_TYPES.includes(rawType) ? '' : rawType,
        tagsFromSourceMeta(sourceMetaValue).join(',')
    ]);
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

function normalizeOrientation(value) {
    return value === 'landscape' ? 'landscape' : (value === 'portrait' ? 'portrait' : '');
}

function normalizeEnabled(value, fallback = 1) {
    if (value === undefined || value === null || value === '') return fallback ? 1 : 0;
    return Number(value) ? 1 : 0;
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
        'mini_qrcode', 'project_name', 'source_table', 'source_id', 'tags'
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
    if (!data.type) data.type = DEFAULT_WORK_TYPE;
    if (data.enabled === undefined || data.enabled === null) data.enabled = 1;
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
    if (query.type) {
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
        sql: `SELECT * FROM works${where.length ? ` WHERE ${where.join(' AND ')}` : ''} ORDER BY sort_order DESC, created_at DESC`,
        params
    };
}

// ===== 文件上传 =====
const storage = multer.diskStorage({
    destination(req, file, cb) { cb(null, UPLOAD_DIR); },
    filename(req, file, cb) {
        const ext = path.extname(file.originalname);
        cb(null, `${uuidv4()}${ext}`);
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
    const rows = queryAll(sql, params);
    res.json({ works: rows, total: rows.length });
});

app.get('/api/works/:id', (req, res) => {
    const row = queryOne('SELECT * FROM works WHERE id = ?', [req.params.id]);
    if (!row) return res.status(404).json({ error: '案例不存在' });
    res.json(row);
});

// ============================================================
// 后台管理 API（需登录）
// ============================================================
app.post('/api/upload', requireAdmin, upload.single('file'), (req, res) => {
    if (!req.file) return res.status(400).json({ error: '未上传文件' });
    const isImage = IMAGE_MIME_TYPES.has(req.file.mimetype);
    const maxSize = isImage ? IMAGE_UPLOAD_LIMIT : VIDEO_UPLOAD_LIMIT;
    if (req.file.size > maxSize) {
        try { fs.unlinkSync(req.file.path); } catch (e) {}
        return res.status(413).json({ error: isImage ? 'IMAGE_TOO_LARGE' : 'FILE_TOO_LARGE' });
    }
    const url = `/uploads/${req.file.filename}`;
    res.json({ url, filename: req.file.originalname, size: req.file.size });
});

app.get('/api/admin/works', requireAdmin, (req, res) => {
    const { sql, params } = buildWorksQuery(req.query, true);
    const rows = queryAll(sql, params);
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
    const id = uuidv4();
    run(`
        INSERT INTO works (id, title, type, tags, description, thumb_url, video_url, media_items, poster_url,
            link_xhs, link_douyin, link_video, link_mini, link_other, link_name,
            mini_qrcode, h5_orientation, project_name, source_table, source_id, source_meta, sort_order, enabled)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
        id, title.trim(), type || DEFAULT_WORK_TYPE, data.tags || '', description || '',
        data.thumb_url || '', data.video_url || '', data.media_items || '', data.poster_url || '',
        data.link_xhs || '', data.link_douyin || '', data.link_video || '', data.link_mini || '',
        data.link_other || '', data.link_name || '',
        data.mini_qrcode || '', data.h5_orientation || '',
        data.project_name || '', data.source_table || '', data.source_id || '', data.source_meta || '',
        data.sort_order || 0,
        data.enabled
    ]);

    res.status(201).json(queryOne('SELECT * FROM works WHERE id = ?', [id]));
});

app.put('/api/works/:id', requireAdmin, (req, res) => {
    const existing = queryOne('SELECT * FROM works WHERE id = ?', [req.params.id]);
    if (!existing) return res.status(404).json({ error: '案例不存在' });

    const fields = [
        'title', 'type', 'tags', 'description',
        'thumb_url', 'video_url', 'media_items', 'poster_url',
        'link_xhs', 'link_douyin', 'link_video', 'link_mini', 'link_other', 'link_name',
        'mini_qrcode', 'h5_orientation', 'project_name', 'source_table', 'source_id', 'source_meta',
        'sort_order', 'enabled'
    ];

    const data = normalizeWorkInput(req.body, existing);
    data.id = req.params.id;
    if (!data.title) return res.status(400).json({ error: '鏍囬涓嶈兘涓虹┖' });

    const sets = fields.map(f => `${f} = ?`).join(', ');
    const values = fields.map(f => data[f] ?? '');
    run(`UPDATE works SET ${sets}, updated_at = datetime('now') WHERE id = ?`, [...values, data.id]);

    res.json(queryOne('SELECT * FROM works WHERE id = ?', [data.id]));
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

// 管理后台页面（已受 Basic Auth 保护）
app.use('/admin', requireAdmin, express.static(path.join(__dirname)));

// 主站页面（与 API 同源，无跨域问题）
app.use(express.static(path.join(__dirname, '..')));

// ============================================================
// 启动
// ============================================================
app.use('/admin', requireAdmin, express.static(path.join(__dirname)));
app.use(express.static(path.join(__dirname, '..')));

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
        console.log(`  密  码:    ${ADMIN_PASS}`);
        console.log(`  数据库:    ${DB_PATH}\n`);
    });
}).catch(err => {
    console.error('数据库初始化失败:', err);
    process.exit(1);
});
