const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');
const { v4: uuidv4 } = require('uuid');

const ROOT = path.resolve(__dirname, '..');
const SOURCE_DIR = path.join(ROOT, 'outputs', 'site-assets', 'aliyun-export-metadata', 'data');
const LOCAL_EXPORT_DIR = path.join(ROOT, 'outputs', 'site-assets', 'aliyun-export-local');
const DB_PATH = path.join(ROOT, 'admin', 'data', 'works.db');
const REPORT_DIR = path.join(ROOT, 'outputs', 'migration');
const TABLES = ['de_program', 'de_video', 'de_ui', 'de_painting', 'de_article'];
const USE_LOCAL_ASSETS = process.argv.includes('--local-assets');

const IMAGE_HOST = 'https://jifenoss.g-shot.cn/';
const VIDEO_HOST = 'http://g-shot.oss-cn-hangzhou.aliyuncs.com/';

const SOURCE_TABLE_CATEGORY = new Map([
  ['de_program', '互动开发'],
  ['de_video', '视频影像'],
  ['de_ui', '视觉设计'],
  ['de_painting', 'IP插画'],
  ['de_article', '内容推文']
]);

const NOISY_TAGS = new Set([
  'h5预约',
  'h5活动',
  'h5原型',
  '小程序端',
  '小程序码',
  '小程序案例'
]);

const NOISY_TAG_PATTERNS = [
  /^source_?id/i
];

const PROJECT_RULES = [
  ['香港置地', ['香港置地', '中環', '金陵中環', '元庐']],
  ['招商蛇口', ['招商', '湖岩', '甲板', '牛田']],
  ['绿城', ['绿城', '房屋4S', '房呱呱', '咏桂', '芝澜', '春月', '映月谷', '青亭', '新年邮局']],
  ['仁恒置地', ['仁恒', '仁恒会', '海和院', '城市星辉']],
  ['龙湖', ['龙湖']],
  ['建杭', ['建杭', '映宸里', '上品荟', '望品']],
  ['中天美好集团', ['中天', '珺楠', '有度']],
  ['中梁', ['中梁', 'M社区']],
  ['合景', ['合景', '观棠', '美好合一', '凤映云起']],
  ['万科', ['万科', '昆吾', '天空之城']],
  ['滨江', ['滨江']],
  ['越城天地', ['越城天地']],
  ['越秀', ['越秀', '漫云府']],
  ['阳光城', ['阳光城', '西江悦']],
  ['日月城', ['日月城', '鉴湖雅颂']],
  ['奥克斯地产', ['奥克斯']],
  ['颐居', ['颐居']],
  ['紫创商务中心', ['紫创']],
  ['大家', ['大家']],
  ['保利', ['保利']],
  ['三盛', ['三盛']],
  ['祥生', ['祥生']],
  ['众安', ['众安']],
  ['奥体建设', ['奥体建设']],
  ['景顺', ['景顺', '胤璞']],
  ['百年翠丽', ['百年翠丽']],
  ['未来七都', ['未来七都', '七都']],
  ['义乌望品', ['义乌望品']],
  ['瑞CLUB', ['瑞CLUB', '瑞系']],
  ['元社CLUB', ['元社CLUB', '元社club']],
  ['IOC潮鸣', ['IOC', '潮鸣']]
];

function readJson(name) {
  return JSON.parse(fs.readFileSync(path.join(SOURCE_DIR, `${name}.json`), 'utf8'));
}

function cleanText(value, max = 240) {
  return String(value || '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

function cleanUrl(value) {
  const raw = cleanText(value, 800);
  if (!raw || raw === '333333') return '';
  if (/^https?:\/\/[^\0<>"']+$/i.test(raw)) return raw;
  if (/^\/[^\0<>"']+$/u.test(raw)) return raw;
  if (/^[^\0<>"':]+$/u.test(raw)) return raw;
  return '';
}

function publicUrlFromRaw(raw, kind) {
  const safe = cleanUrl(raw);
  if (!safe) return '';
  const url = /^https?:\/\//i.test(safe)
    ? safe
    : (kind === 'video' ? VIDEO_HOST : IMAGE_HOST) + safe.replace(/^\/+/, '');
  return encodeURI(url);
}

function findLocalMedia(table, id, field) {
  const dir = path.join(LOCAL_EXPORT_DIR, 'media', field === 'video' ? 'videos' : 'images');
  if (!fs.existsSync(dir)) return '';
  const prefix = `${table}_${id}_${field}_`;
  const file = fs.readdirSync(dir).find(name => name.startsWith(prefix));
  if (!file) return '';
  return `/outputs/site-assets/aliyun-export-local/media/${field === 'video' ? 'videos' : 'images'}/${encodeURIComponent(file).replace(/%2F/g, '/')}`;
}

function sourceText(row) {
  return [row.title, row.video, row.img, row.h5_url, row.path].map(v => cleanText(v, 500)).join(' ');
}

function inferProject(row) {
  const text = sourceText(row);
  for (const [project, keys] of PROJECT_RULES) {
    if (keys.some(key => text.includes(key))) return project;
  }
  return '待确认';
}

function typeFor(table, row) {
  const label = cleanText(row.label, 40);
  if (SOURCE_TABLE_CATEGORY.has(table)) return SOURCE_TABLE_CATEGORY.get(table);
  if (/(IP|手绘|表情包)/i.test(label)) return 'IP插画';
  return '视觉设计';
}

function canonicalTag(tag) {
  return String(tag || '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^h5$/i, 'H5')
    .slice(0, 80);
}

function isNoisyTag(tag) {
  const normalized = String(tag || '').trim().toLowerCase();
  if (!normalized) return true;
  if (NOISY_TAGS.has(normalized)) return true;
  return NOISY_TAG_PATTERNS.some(pattern => pattern.test(normalized));
}

function uniqueTags(values) {
  const tags = [];
  const keys = new Set();
  values
    .flatMap(value => cleanText(value, 500).split(/[,，、;|/]+/u))
    .map(tag => canonicalTag(tag))
    .filter(Boolean)
    .filter(tag => !isNoisyTag(tag))
    .forEach(tag => {
      const key = tag.toLowerCase();
      if (keys.has(key)) return;
      keys.add(key);
      tags.push(tag);
    });
  return tags;
}

function tagsFor(table, row, project) {
  const label = cleanText(row.label, 80);
  const tags = uniqueTags([
    label,
    row.tag || '',
    row.tags || '',
    row.description || ''
  ]);

  if (table === 'de_article') tags.push('公众号运营');
  if (table === 'de_video') tags.push('短视频');
  if (table === 'de_painting') tags.push('IP打造');
  if (table === 'de_ui') tags.push('视觉设计');
  if (table === 'de_program') {
    if (String(row.type) === '1') tags.push('H5');
    if (String(row.type) === '2') tags.push('小程序');
    if (project && project !== '待确认') tags.unshift(project);
  }

  if (/小红书/i.test(label)) tags.push('小红书');
  if (/抖音/i.test(label)) tags.push('抖音');
  if (/表情包/i.test(label)) tags.push('表情包');
  if (/手绘/i.test(label)) tags.push('手绘');

  const cleaned = uniqueTags(tags);
  return (cleaned.length ? cleaned : ['互动开发']).slice(0, 6);
}

function descriptionFor(table, row, project) {
  const sourceName = {
    de_program: 'H5 案例',
    de_video: '视频案例',
    de_ui: '视觉设计案例',
    de_painting: 'IP/插画案例',
    de_article: '内容推文案例'
  }[table] || '案例';
  return `${project === '待确认' ? '' : `${project} · `}${sourceName}`;
}

function buildWork(table, row) {
  const title = cleanText(row.title, 120);
  const project = inferProject(row);
  const thumbLocal = USE_LOCAL_ASSETS ? findLocalMedia(table, row.id, 'img') : '';
  const videoLocal = USE_LOCAL_ASSETS && table === 'de_video' ? findLocalMedia(table, row.id, 'video') : '';
  const thumbUrl = publicUrlFromRaw(row.img, 'image') || thumbLocal;
  const videoUrl = table === 'de_video' ? (publicUrlFromRaw(row.video, 'video') || videoLocal) : '';
  const h5Url = table === 'de_program' && String(row.type) === '1' ? cleanUrl(row.h5_url) : '';
  const h5Orientation = table === 'de_program' && String(row.type) === '1'
    ? (['29', '40'].includes(String(row.id)) ? 'landscape' : 'portrait')
    : '';
  const miniPath = table === 'de_program' && String(row.type) === '2'
    ? [cleanText(row.appid, 80), cleanText(row.path, 200)].filter(Boolean).join(' | ')
    : '';
  const demoUrl = table === 'de_program' && String(row.type) === '2'
    ? `/mini-program-demo.html?source_table=${encodeURIComponent(table)}&source_id=${encodeURIComponent(String(row.id))}`
    : '';
  const externalUrl = table === 'de_article' ? cleanUrl(row.url) : (h5Url || demoUrl);
  const sort = Number.parseInt(row.sort || '0', 10) || 0;
  const featuredBoost = row.is_featured === '2' ? 10000 : 0;

  const sourceMeta = {
    source: 'miniprogram-export',
    asset_mode: USE_LOCAL_ASSETS ? 'local-export' : 'source-url',
    table,
    id: String(row.id),
    raw_label: cleanText(row.label, 80),
    raw_type: cleanText(row.type, 40),
    raw_img: cleanText(row.img, 500),
    raw_video: cleanText(row.video, 500),
    raw_h5_url: cleanText(row.h5_url, 500),
    raw_appid: cleanText(row.appid, 100),
    raw_path: cleanText(row.path, 300),
    ctime: cleanText(row.ctime, 40),
    uptime: cleanText(row.uptime, 40)
  };

  return {
    id: uuidv4(),
    title,
    type: typeFor(table, row),
    tags: tagsFor(table, row, project).join(', '),
    description: descriptionFor(table, row, project),
    thumb_url: thumbUrl,
    video_url: videoUrl,
    media_items: '',
    poster_url: '',
    link_xhs: '',
    link_douyin: '',
    link_video: '',
    link_mini: miniPath,
    link_other: externalUrl,
    link_name: externalUrl ? (table === 'de_article' ? '公众号原文' : (demoUrl ? '模拟预览' : 'H5 链接')) : '',
    mini_qrcode: '',
    h5_orientation: h5Orientation,
    project_name: project,
    source_table: table,
    source_id: String(row.id),
    source_meta: JSON.stringify(sourceMeta),
    featured_enabled: 0,
    featured_rank: 0,
    published_at: cleanText(row.uptime || row.ctime, 40).slice(0, 10),
    display_score: featuredBoost + sort,
    sort_order: featuredBoost + sort,
    enabled: 1
  };
}

function ensureSchema(db) {
  db.run(`
    CREATE TABLE IF NOT EXISTS works (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT '',
      tags TEXT DEFAULT '',
      description TEXT DEFAULT '',
      thumb_url TEXT DEFAULT '',
      video_url TEXT DEFAULT '',
      media_items TEXT DEFAULT '',
      poster_url TEXT DEFAULT '',
      link_xhs TEXT DEFAULT '',
      link_douyin TEXT DEFAULT '',
      link_video TEXT DEFAULT '',
      link_mini TEXT DEFAULT '',
      link_other TEXT DEFAULT '',
      link_name TEXT DEFAULT '',
      mini_qrcode TEXT DEFAULT '',
      h5_orientation TEXT DEFAULT '',
      project_name TEXT DEFAULT '',
      source_table TEXT DEFAULT '',
      source_id TEXT DEFAULT '',
      source_meta TEXT DEFAULT '',
      featured_enabled INTEGER DEFAULT 0,
      featured_rank INTEGER DEFAULT 0,
      published_at TEXT DEFAULT '',
      display_score INTEGER DEFAULT 0,
      sort_order INTEGER DEFAULT 0,
      enabled INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `);
  for (const ddl of [
    "ALTER TABLE works ADD COLUMN tags TEXT DEFAULT ''",
    "ALTER TABLE works ADD COLUMN media_items TEXT DEFAULT ''",
    "ALTER TABLE works ADD COLUMN mini_qrcode TEXT DEFAULT ''",
    "ALTER TABLE works ADD COLUMN h5_orientation TEXT DEFAULT ''",
    "ALTER TABLE works ADD COLUMN project_name TEXT DEFAULT ''",
    "ALTER TABLE works ADD COLUMN source_table TEXT DEFAULT ''",
    "ALTER TABLE works ADD COLUMN source_id TEXT DEFAULT ''",
    "ALTER TABLE works ADD COLUMN source_meta TEXT DEFAULT ''",
    "ALTER TABLE works ADD COLUMN featured_enabled INTEGER DEFAULT 0",
    "ALTER TABLE works ADD COLUMN featured_rank INTEGER DEFAULT 0",
    "ALTER TABLE works ADD COLUMN published_at TEXT DEFAULT ''",
    "ALTER TABLE works ADD COLUMN display_score INTEGER DEFAULT 0"
  ]) {
    try { db.run(ddl); } catch (_) {}
  }
  db.run("CREATE UNIQUE INDEX IF NOT EXISTS idx_works_source ON works(source_table, source_id) WHERE source_table <> '' AND source_id <> ''");
}

function getExistingBySource(db, table, id) {
  const stmt = db.prepare('SELECT id FROM works WHERE source_table = ? AND source_id = ?');
  stmt.bind([table, String(id)]);
  const row = stmt.step() ? stmt.getAsObject() : null;
  stmt.free();
  return row;
}

function upsertWork(db, work, mode) {
  const existing = getExistingBySource(db, work.source_table, work.source_id);
  if (existing && mode !== 'refresh') return 'skipped';
  const fields = [
    'title', 'type', 'tags', 'description', 'thumb_url', 'video_url', 'media_items', 'poster_url',
    'link_xhs', 'link_douyin', 'link_video', 'link_mini', 'link_other', 'link_name',
    'mini_qrcode', 'h5_orientation', 'project_name', 'source_table', 'source_id', 'source_meta',
    'featured_enabled', 'featured_rank', 'published_at', 'display_score', 'sort_order', 'enabled'
  ];
  if (existing) {
    const sets = fields.map(f => `${f} = ?`).join(', ');
    db.run(`UPDATE works SET ${sets}, updated_at = datetime('now') WHERE id = ?`, [...fields.map(f => work[f]), existing.id]);
    return 'updated';
  }
  db.run(
    `INSERT INTO works (id, ${fields.join(', ')}) VALUES (${['?'].concat(fields.map(() => '?')).join(', ')})`,
    [work.id, ...fields.map(f => work[f])]
  );
  return 'inserted';
}

(async () => {
  const mode = process.argv.includes('--refresh') ? 'refresh' : 'insert-only';
  const SQL = await initSqlJs();
  const db = fs.existsSync(DB_PATH)
    ? new SQL.Database(fs.readFileSync(DB_PATH))
    : new SQL.Database();
  ensureSchema(db);

  const works = TABLES.flatMap(table => {
    const data = readJson(table);
    return data.map(row => buildWork(table, row));
  });

  const report = { mode, total: works.length, inserted: 0, updated: 0, skipped: 0, needsProjectReview: [] };
  for (const work of works) {
    const status = upsertWork(db, work, mode);
    report[status] += 1;
    if (work.project_name === '待确认') {
      report.needsProjectReview.push({
        source_table: work.source_table,
        source_id: work.source_id,
        title: work.title,
        type: work.type
      });
    }
  }

  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.writeFileSync(DB_PATH, Buffer.from(db.export()));
  fs.mkdirSync(REPORT_DIR, { recursive: true });
  fs.writeFileSync(path.join(REPORT_DIR, 'miniprogram-case-migration-report.json'), JSON.stringify(report, null, 2));
  fs.writeFileSync(
    path.join(REPORT_DIR, 'project-review.tsv'),
    ['source_table\tsource_id\ttype\ttitle']
      .concat(report.needsProjectReview.map(r => `${r.source_table}\t${r.source_id}\t${r.type}\t${r.title}`))
      .join('\n')
  );
  console.log(JSON.stringify(report, null, 2));
})();
