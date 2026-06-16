const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

const ROOT = path.resolve(__dirname, '..');
const DB_PATH = path.join(ROOT, 'admin', 'data', 'works.db');

const SOURCE_TABLE_CATEGORY = new Map([
  ['de_program', '互动开发'],
  ['de_video', '视频影像'],
  ['de_ui', '视觉设计'],
  ['de_painting', 'IP插画'],
  ['de_article', '内容推文']
]);

const NOISY_TAG_PATTERNS = [
  /^source_?id/i
];

const NOISY_TAGS = new Set([
  'h5预约',
  'h5活动',
  'h5原型',
  '小程序端',
  '小程序码',
  '小程序案例'
]);

const TARGET_TABLES = new Set(Array.from(SOURCE_TABLE_CATEGORY.keys()));

function toText(value, max = 4000) {
  if (value === undefined || value === null) return '';
  return String(value).replace(/\0/g, '').trim().slice(0, max);
}

function splitTags(value) {
  return toText(value, 4000)
    .split(/[\s,，、;|/]+/u)
    .map(tag => tag.trim())
    .filter(Boolean);
}

function canonicalTag(tag) {
  const raw = toText(tag, 100);
  if (/^h5$/i.test(raw)) return 'H5';
  const value = raw.toLowerCase();
  if (!value) return '';
  return value;
}

function isNoisyTag(tag) {
  const value = canonicalTag(tag);
  if (!value) return true;
  if (NOISY_TAGS.has(value)) return true;
  return NOISY_TAGS.has(value.toLowerCase()) || NOISY_TAG_PATTERNS.some(pattern => pattern.test(value));
}

function normalizeTagList(values) {
  const result = [];
  const keys = new Set();
  values
    .filter(Boolean)
    .flatMap(splitTags)
    .forEach(tag => {
      const key = canonicalTag(tag);
      if (!key || isNoisyTag(key)) return;
      const lowered = key.toLowerCase();
      if (keys.has(lowered)) return;
      keys.add(lowered);
      result.push(key);
    });
  return result;
}

function parseSourceMeta(sourceMetaValue) {
  const text = toText(sourceMetaValue, 20000);
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch (e) {
    return {};
  }
}

function hasColumn(db, tableName, columnName) {
  const stmt = db.prepare(`PRAGMA table_info(${tableName})`);
  const names = [];
  while (stmt.step()) {
    const row = stmt.getAsObject();
    if (row && row.name) names.push(row.name);
  }
  stmt.free();
  return names.includes(columnName);
}

function deriveCategory(row) {
  if (TARGET_TABLES.has(row.source_table)) {
    return SOURCE_TABLE_CATEGORY.get(row.source_table);
  }
  return toText(row.type, 100) || '互动开发';
}

function deriveTags(row) {
  const sourceMeta = parseSourceMeta(row.source_meta);
  const sourceLabel = sourceMeta.raw_label || sourceMeta.label || '';
  const tableFallback = sourceMeta.source_table || sourceMeta.table || '';
  const rawType = toText(sourceMeta.raw_type || sourceMeta.type, 20);

  const tags = normalizeTagList([
    sourceLabel,
    row.tags,
    row.type,
    rawType === '1' ? 'H5' : '',
    rawType === '2' ? '小程序' : ''
  ]);
  const fallbackCategory = deriveCategory({
    source_table: tableFallback || toText(row.source_table, 100),
    type: toText(row.type, 100)
  });
  if (!tags.length) tags.push(fallbackCategory || '互动开发');
  return tags.join(', ');
}

function queryAll(db, sql, params = []) {
  const stmt = db.prepare(sql);
  if (params.length) stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

function readArgs() {
  const argv = process.argv.slice(2);
  const args = {
    dryRun: argv.includes('--dry-run'),
    verbose: argv.includes('--verbose'),
    tables: new Set()
  };
  const tableArg = argv.find(arg => arg.startsWith('--table='));
  if (tableArg) {
    tableArg.replace('--table=', '').split(',').forEach(name => {
      const table = toText(name, 64);
      if (table) args.tables.add(table);
    });
  } else {
    SOURCE_TABLE_CATEGORY.forEach((_, table) => args.tables.add(table));
  }
  return args;
}

(async () => {
  const args = readArgs();
  const SQL = await initSqlJs();
  const db = fs.existsSync(DB_PATH)
    ? new SQL.Database(fs.readFileSync(DB_PATH))
    : null;

  if (!db) {
    console.error(`[relabel] 数据库不可用: ${DB_PATH}`);
    process.exitCode = 1;
    return;
  }

  const hasTags = hasColumn(db, 'works', 'tags');
  if (!hasTags) {
    try {
      db.run("ALTER TABLE works ADD COLUMN tags TEXT DEFAULT ''");
    } catch (_) {}
  }
  const hasType = hasColumn(db, 'works', 'type');
  if (!hasType) {
    console.error('[relabel] 无法找到 works.type，请先运行服务端初始化迁移');
    process.exitCode = 1;
    return;
  }

  const rows = queryAll(
    db,
    `SELECT id, title, type, tags, source_table, source_meta FROM works WHERE source_table <> ''`
  ).filter(row => args.tables.has(row.source_table));

  const tableRows = {};
  rows.forEach(row => {
    if (!tableRows[row.source_table]) tableRows[row.source_table] = 0;
    tableRows[row.source_table] += 1;
  });

  const report = {
    total: rows.length,
    changed: 0,
    typeFixed: 0,
    tagsFixed: 0,
    byTable: tableRows,
    updated: [],
    skipped: []
  };

  rows.forEach(row => {
    const nextType = deriveCategory(row);
    const nextTags = deriveTags(row);
    const oldType = toText(row.type, 100);
    const oldTags = toText(row.tags, 2000);
    const updated = {
      id: row.id,
      title: row.title,
      source_table: row.source_table,
      type: { from: oldType, to: nextType },
      tags: { from: oldTags, to: nextTags }
    };

    if (oldType === nextType && oldTags === nextTags) {
      report.skipped.push(updated);
      return;
    }

    if (args.verbose) report.updated.push(updated);
    report.changed += 1;
    if (oldType !== nextType) report.typeFixed += 1;
    if (oldTags !== nextTags) report.tagsFixed += 1;

    if (!args.dryRun) {
      db.run('UPDATE works SET type = ?, tags = ?, updated_at = datetime(\'now\') WHERE id = ?', [
        nextType,
        nextTags,
        row.id
      ]);
    }
  });

  if (!args.dryRun) {
    const data = db.export();
    fs.writeFileSync(DB_PATH, Buffer.from(data));
  }

  console.log(JSON.stringify(report, null, 2));
  if (args.dryRun) {
    console.log('[relabel] DRY RUN：未写入数据库。');
  } else {
    console.log('[relabel] 已完成写入数据库。');
  }
})();
