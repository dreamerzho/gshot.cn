const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SOURCE_ROOT = path.join(ROOT, '小程序');
const OUT_DIR = path.join(ROOT, 'assets', 'miniprogram-demos');
const OUT_FILE = path.join(OUT_DIR, 'source-index.json');

const MANUAL_APPID_MAP = {
  wxef11e3fa48747792: '仁恒'
};

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (_) {
    return null;
  }
}

function readText(file) {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch (_) {
    return '';
  }
}

function walk(dir, predicate, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      if (ent.name === 'node_modules' || ent.name === '.git') continue;
      walk(full, predicate, out);
    } else if (predicate(full)) {
      out.push(full);
    }
  }
  return out;
}

function toWebPath(absPath) {
  return '/' + path.relative(ROOT, absPath).split(path.sep).map(encodeURIComponent).join('/');
}

function resolveAsset(root, pagePath, rawSrc, fallbackCover) {
  const src = String(rawSrc || '').trim();
  if (!src) return '';
  if (src.includes('{{')) return fallbackCover || '';
  if (/^https?:\/\//i.test(src)) return src;
  if (/^\/\//.test(src)) return 'https:' + src;
  if (src.startsWith('/')) {
    const abs = path.join(root, src.replace(/^\/+/, ''));
    return fs.existsSync(abs) ? toWebPath(abs) : src;
  }
  const pageDir = path.dirname(pagePath);
  const rel = path.posix.normalize(path.posix.join(pageDir, src));
  const abs = path.join(root, ...rel.split('/'));
  return fs.existsSync(abs) ? toWebPath(abs) : src;
}

function sanitizeClass(value) {
  return String(value || '')
    .replace(/\{\{[^}]+\}\}/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanAttrs(attrs, root, pagePath, fallbackCover) {
  const kept = [];
  const attrRe = /([:@\w-]+)\s*=\s*"([^"]*)"/g;
  let match;
  while ((match = attrRe.exec(attrs))) {
    const name = match[1];
    let value = match[2];
    if (
      name.startsWith('wx:') ||
      name.startsWith('bind') ||
      name.startsWith('catch') ||
      name.startsWith('data-') ||
      name === 'id' ||
      name === 'name' ||
      name === 'animation'
    ) {
      continue;
    }
    if (name === 'class') {
      value = sanitizeClass(value);
      if (value) kept.push(`class="${escapeAttr(value)}"`);
      continue;
    }
    if (name === 'src') {
      const resolved = resolveAsset(root, pagePath, value, fallbackCover);
      if (resolved) kept.push(`src="${escapeAttr(resolved)}"`);
      continue;
    }
    if (name === 'style') {
      value = value.replace(/url\(['"]?\{\{[^}]+\}\}[^'")]*/g, `url('${fallbackCover || ''}`);
      kept.push(`style="${escapeAttr(value)}"`);
      continue;
    }
    if (name === 'mode') continue;
    kept.push(`${name}="${escapeAttr(value)}"`);
  }
  return kept.length ? ' ' + kept.join(' ') : '';
}

function escapeAttr(value) {
  return String(value || '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[ch]);
}

function replaceMustache(text, context) {
  return String(text || '').replace(/\{\{\s*([^}]+)\s*\}\}/g, (_, expr) => {
    if (/title/.test(expr)) return context.title;
    if (/label|tag/.test(expr)) return context.label;
    if (/ctime|time|date/.test(expr)) return context.date;
    if (/nav|name/.test(expr)) return context.title;
    return '';
  });
}

function convertWxml(raw, root, pagePath, context) {
  let html = String(raw || '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<\/image>/g, '')
    .replace(/<image\b([^>]*)\/?>/g, (_, attrs) => {
      const safeAttrs = cleanAttrs(attrs, root, pagePath, context.cover);
      return `<img${safeAttrs} alt="">`;
    });

  const tagMap = {
    view: 'div',
    text: 'span',
    block: 'div',
    'scroll-view': 'div',
    swiper: 'div',
    'swiper-item': 'div',
    video: 'div',
    'web-view': 'div'
  };

  html = html.replace(/<\/?([a-zA-Z-]+)([^>]*)>/g, (full, tag, attrs) => {
    if (tag === 'img') return full;
    const lower = tag.toLowerCase();
    const mapped = tagMap[lower] || lower;
    if (full.startsWith('</')) return `</${mapped}>`;
    if (lower === 'input') return `<div class="mp-input">${context.title}</div>`;
    if (lower === 'button') return `<button${cleanAttrs(attrs, root, pagePath, context.cover)}>`;
    const safeAttrs = cleanAttrs(attrs, root, pagePath, context.cover);
    const extraClass = lower === 'swiper' ? ' class="mp-swiper"' : (lower === 'swiper-item' ? ' class="mp-swiper-item"' : '');
    return `<${mapped}${safeAttrs || extraClass}>`;
  });

  html = replaceMustache(html, context)
    .replace(/\s(wx:|bind|catch|data-)[\w:-]+="[^"]*"/g, '')
    .replace(/<div\s*><\/div>/g, '');

  return html.trim();
}

function convertCss(css) {
  return String(css || '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(\d+(?:\.\d+)?)rpx/g, (_, n) => `${Number(n) / 2}px`);
}

function buildProject(appJsonFile) {
  const root = path.dirname(appJsonFile);
  const app = readJson(appJsonFile) || {};
  const projectConfig = readJson(path.join(root, 'project.config.json')) || {};
  const relRoot = path.relative(ROOT, root).split(path.sep).join('/');
  const sourceName = path.relative(SOURCE_ROOT, root).split(path.sep).join('/');
  const appid = projectConfig.appid || '';
  const pages = Array.isArray(app.pages) ? app.pages : [];
  const appCss = convertCss(readText(path.join(root, 'app.wxss')));

  const pageEntries = {};
  for (const page of pages) {
    const pageDir = path.join(root, ...page.split('/'));
    const wxml = readText(pageDir + '.wxml');
    if (!wxml) continue;
    const wxss = convertCss(readText(pageDir + '.wxss'));
    pageEntries[page] = {
      path: page,
      title: readJson(pageDir + '.json')?.navigationBarTitleText || '',
      htmlTemplate: wxml,
      css: `${appCss}\n${wxss}`.slice(0, 30000)
    };
  }

  return {
    name: sourceName,
    root: relRoot,
    appid,
    title: app.window?.navigationBarTitleText || sourceName.split('/')[0],
    pages,
    tabBar: app.tabBar?.list || [],
    pagesData: pageEntries
  };
}

const appJsonFiles = walk(SOURCE_ROOT, file => path.basename(file) === 'app.json');
const projects = appJsonFiles.map(buildProject).filter(project => project.appid || project.pages.length);
const byAppid = {};
for (const project of projects) {
  if (!project.appid) continue;
  byAppid[project.appid] = project.name;
}
Object.assign(byAppid, MANUAL_APPID_MAP);

for (const project of projects) {
  for (const [pagePath, page] of Object.entries(project.pagesData)) {
    page.html = convertWxml(page.htmlTemplate, path.join(ROOT, project.root), pagePath, {
      title: project.title,
      label: project.name.split('/')[0],
      date: '2026',
      cover: '__CASE_COVER__'
    });
    delete page.htmlTemplate;
  }
}

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(OUT_FILE, JSON.stringify({
  generatedAt: new Date().toISOString(),
  sourceRoot: '小程序',
  byAppid,
  projects
}, null, 2));

console.log(`Wrote ${OUT_FILE}`);
console.log(`Projects: ${projects.length}`);
