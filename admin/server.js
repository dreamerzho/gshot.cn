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
            description TEXT DEFAULT '',
            thumb_url   TEXT DEFAULT '',
            video_url   TEXT DEFAULT '',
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
    db.run('CREATE INDEX IF NOT EXISTS idx_works_type    ON works(type)');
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
    limits: { fileSize: 500 * 1024 * 1024 },
    fileFilter(req, file, cb) {
        const allowed = [
            'image/jpeg', 'image/png', 'image/webp', 'image/gif',
            'video/mp4', 'video/webm', 'video/quicktime'
        ];
        if (allowed.includes(file.mimetype)) {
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
    const { type, enabled } = req.query;
    let rows;

    if (type) {
        rows = queryAll(
            'SELECT * FROM works WHERE type = ? AND enabled = 1 ORDER BY sort_order DESC, created_at DESC',
            [type]
        );
    } else if (enabled !== undefined) {
        rows = queryAll(
            'SELECT * FROM works WHERE enabled = ? ORDER BY sort_order DESC, created_at DESC',
            [Number(enabled)]
        );
    } else {
        rows = queryAll(
            'SELECT * FROM works WHERE enabled = 1 ORDER BY sort_order DESC, created_at DESC'
        );
    }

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
    const url = `/uploads/${req.file.filename}`;
    res.json({ url, filename: req.file.originalname, size: req.file.size });
});

app.post('/api/works', requireAdmin, (req, res) => {
    const {
        title, type, description,
        thumb_url, video_url, poster_url,
        link_xhs, link_douyin, link_video, link_mini, link_other, link_name,
        mini_qrcode, h5_orientation,
        project_name, source_table, source_id, source_meta,
        sort_order, enabled
    } = req.body;

    if (!title || !title.trim()) {
        return res.status(400).json({ error: '标题不能为空' });
    }

    const id = uuidv4();
    run(`
        INSERT INTO works (id, title, type, description, thumb_url, video_url, poster_url,
            link_xhs, link_douyin, link_video, link_mini, link_other, link_name,
            mini_qrcode, h5_orientation, project_name, source_table, source_id, source_meta, sort_order, enabled)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
        id, title.trim(), type || '品牌战略', description || '',
        thumb_url || '', video_url || '', poster_url || '',
        link_xhs || '', link_douyin || '', link_video || '', link_mini || '',
        link_other || '', link_name || '',
        mini_qrcode || '', h5_orientation === 'landscape' ? 'landscape' : (h5_orientation === 'portrait' ? 'portrait' : ''),
        project_name || '', source_table || '', source_id || '', source_meta || '',
        parseInt(sort_order) || 0,
        enabled !== undefined ? (enabled ? 1 : 0) : 1
    ]);

    res.status(201).json(queryOne('SELECT * FROM works WHERE id = ?', [id]));
});

app.put('/api/works/:id', requireAdmin, (req, res) => {
    const existing = queryOne('SELECT * FROM works WHERE id = ?', [req.params.id]);
    if (!existing) return res.status(404).json({ error: '案例不存在' });

    const fields = [
        'title', 'type', 'description',
        'thumb_url', 'video_url', 'poster_url',
        'link_xhs', 'link_douyin', 'link_video', 'link_mini', 'link_other', 'link_name',
        'mini_qrcode', 'h5_orientation', 'project_name', 'source_table', 'source_id', 'source_meta',
        'sort_order', 'enabled'
    ];

    const data = { ...existing, ...req.body, id: req.params.id };
    if (data.sort_order !== undefined) data.sort_order = parseInt(data.sort_order) || 0;
    if (data.enabled !== undefined) data.enabled = Number(data.enabled) ? 1 : 0;
    if (data.title !== undefined) data.title = data.title.trim();
    data.h5_orientation = data.h5_orientation === 'landscape' ? 'landscape' : (data.h5_orientation === 'portrait' ? 'portrait' : '');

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
