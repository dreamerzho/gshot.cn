const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

const ROOT = path.resolve(__dirname, '..');
const DB_PATH = path.join(ROOT, 'admin', 'data', 'works.db');
const VIDEO_HOST = 'http://g-shot.oss-cn-hangzhou.aliyuncs.com/';

function toText(value, max = 4000) {
  if (value === undefined || value === null) return '';
  return String(value).replace(/\0/g, '').trim().slice(0, max);
}

function cleanUrl(value) {
  const raw = toText(value, 1000).replace(/\s+/g, ' ');
  if (!raw || raw === '333333') return '';
  if (/^https?:\/\/[^\0<>"']+$/i.test(raw)) return raw;
  if (/^[^\0<>"':]+$/u.test(raw)) return raw;
  return '';
}

function ossVideoUrl(rawVideo) {
  const safe = cleanUrl(rawVideo);
  if (!safe) return '';
  const url = /^https?:\/\//i.test(safe) ? safe : VIDEO_HOST + safe.replace(/^\/+/, '');
  return encodeURI(url);
}

function parseMeta(value) {
  try {
    return JSON.parse(toText(value, 20000));
  } catch (_) {
    return {};
  }
}

function queryAll(db, sql, params = []) {
  const stmt = db.prepare(sql);
  if (params.length) stmt.bind(params);
  const rows = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}

(async () => {
  const dryRun = process.argv.includes('--dry-run');
  const SQL = await initSqlJs();

  if (!fs.existsSync(DB_PATH)) {
    console.error(`[repair-video] database not found: ${DB_PATH}`);
    process.exitCode = 1;
    return;
  }

  const db = new SQL.Database(fs.readFileSync(DB_PATH));
  const rows = queryAll(
    db,
    "SELECT id, title, source_id, video_url, source_meta FROM works WHERE source_table = 'de_video'"
  );

  const report = {
    dryRun,
    scanned: rows.length,
    repaired: 0,
    unchanged: 0,
    missingRawVideo: 0,
    updates: []
  };

  rows.forEach(row => {
    const current = toText(row.video_url, 2000);
    if (current) {
      report.unchanged += 1;
      return;
    }

    const meta = parseMeta(row.source_meta);
    const nextUrl = ossVideoUrl(meta.raw_video || meta.video || '');
    if (!nextUrl) {
      report.missingRawVideo += 1;
      return;
    }

    report.repaired += 1;
    report.updates.push({
      source_id: row.source_id,
      title: row.title,
      video_url: nextUrl
    });

    if (!dryRun) {
      db.run("UPDATE works SET video_url = ?, updated_at = datetime('now') WHERE id = ?", [nextUrl, row.id]);
    }
  });

  if (!dryRun) {
    fs.writeFileSync(DB_PATH, Buffer.from(db.export()));
  }

  console.log(JSON.stringify(report, null, 2));
})();
