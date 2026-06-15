const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const FRONT_PATH = process.env.FRONT_PATH || '/index-original-style.html';
const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASS = process.env.ADMIN_PASS || 'gshot2026';
const BASIC_AUTH = Buffer.from(`${ADMIN_USER}:${ADMIN_PASS}`).toString('base64');

(async () => {
    const browser = await chromium.launch({ headless: true });
    const results = [];

    function log(type, msg) {
        results.push(`[${type}] ${msg}`);
    }

    function isExpectedExternalPreviewNoise(text) {
        return /Failed to load resource: the server responded with a status of (403|404)/.test(text || '');
    }

    try {
        const page = await browser.newPage();
        const errors = [];
        page.on('pageerror', err => errors.push(err.message));
        page.on('console', msg => {
            const text = msg.text();
            if (msg.type() === 'error' && !isExpectedExternalPreviewNoise(text)) errors.push(text);
        });

        await page.goto(`${BASE_URL}${FRONT_PATH}`, { waitUntil: 'domcontentloaded', timeout: 15000 });
        await page.waitForTimeout(1000);

        const title = await page.title();
        log('PASS', `Front page loaded: ${title}`);

        const worksSection = await page.$('#works');
        log(worksSection ? 'PASS' : 'FAIL', 'Works section is present');

        const navState = await page.$eval('#navbar', el => {
            const style = getComputedStyle(el);
            const rect = el.getBoundingClientRect();
            return {
                position: style.position,
                top: Math.round(rect.top),
                visibility: style.visibility,
                opacity: style.opacity
            };
        });
        log(navState.position === 'fixed' && navState.top === 0 && navState.visibility === 'visible' && navState.opacity === '1'
            ? 'PASS'
            : 'FAIL',
            `Navbar fixed state: ${JSON.stringify(navState)}`);

        const mainCards = await page.$$('#main-works-grid .work-card');
        log(mainCards.length > 0 ? 'PASS' : 'FAIL', `Main work cards: ${mainCards.length}`);
        const coverTagCount = await page.$$eval('#main-works-grid .work-cover-tags .work-tag', els => els.length);
        log(coverTagCount > 0 ? 'PASS' : 'FAIL', `Front cover tag chips: ${coverTagCount}`);

        const tags = await page.$$('#main-filter-tags .filter-tag');
        log(tags.length > 0 ? 'PASS' : 'FAIL', `Filter tags: ${tags.length}`);
        if (tags.length > 1) {
            await page.evaluate(() => {
                const tag = document.querySelectorAll('#main-filter-tags .filter-tag')[1];
                if (tag) tag.click();
            });
            await page.waitForTimeout(300);
            const activeText = await page.$eval('#main-filter-tags .filter-tag.active', el => el.textContent.trim());
            log('PASS', `Filter click works: ${activeText}`);
        }

        await page.evaluate(() => {
            const tag = Array.from(document.querySelectorAll('#main-filter-tags .filter-tag')).find(el => el.textContent.trim() === 'IP插画');
            if (tag) tag.click();
        });
        await page.waitForTimeout(300);
        const groupedViewerState = await page.evaluate(() => {
            const grouped = document.querySelector('#main-works-grid .work-card.is-grouped');
            if (grouped) grouped.click();
            return {
                groupedCards: document.querySelectorAll('#main-works-grid .work-card.is-grouped').length,
                badgeCount: document.querySelectorAll('#main-works-grid .work-group-count').length,
                modalActive: document.querySelector('#image-viewer-modal')?.classList.contains('active') || false,
                thumbCount: document.querySelectorAll('#image-viewer-strip .image-viewer-thumb').length
            };
        });
        log(groupedViewerState.groupedCards > 0 && groupedViewerState.badgeCount > 0 && groupedViewerState.modalActive && groupedViewerState.thumbCount > 1
            ? 'PASS'
            : 'FAIL',
            `Grouped design viewer: ${JSON.stringify(groupedViewerState)}`);
        await page.evaluate(() => window.closeImageViewerModal && window.closeImageViewerModal());

        await page.evaluate(() => window.openWorksDrawer && window.openWorksDrawer('全部'));
        await page.waitForTimeout(400);
        const drawerBefore = await page.$eval('#drawer-grid', el => el.querySelectorAll('.drawer-card').length);
        await page.evaluate(() => {
            const body = document.querySelector('.works-drawer .drawer-body');
            if (body) {
                body.scrollTop = body.scrollHeight;
                body.dispatchEvent(new Event('scroll'));
            }
        });
        await page.waitForTimeout(700);
        const drawerAfter = await page.$eval('#drawer-grid', el => el.querySelectorAll('.drawer-card').length);
        const fallbackButtonVisible = await page.$eval('#drawer-load-more', el => getComputedStyle(el).display !== 'none');
        log(drawerAfter > drawerBefore ? 'PASS' : 'FAIL', `Drawer auto-load cards: ${drawerBefore} -> ${drawerAfter}, fallback button visible: ${fallbackButtonVisible}`);
        await page.evaluate(() => window.closeWorksDrawer && window.closeWorksDrawer());

        const apiResponse = await page.request.get(`${BASE_URL}/api/works`);
        log(apiResponse.ok() ? 'PASS' : 'FAIL', `/api/works status ${apiResponse.status()}`);
        const apiJson = await apiResponse.json();
        log(Array.isArray(apiJson.works) ? 'PASS' : 'FAIL', `/api/works total ${apiJson.total}`);
        const types = Array.from(new Set((apiJson.works || []).map(w => w.type))).sort();
        const expectedTypes = ['互动开发', '视觉设计', 'IP插画', '视频影像', '内容推文'].sort();
        const typeSetOk = types.length === expectedTypes.length && expectedTypes.every(type => types.includes(type));
        log(typeSetOk ? 'PASS' : 'FAIL', `Consolidated work types: ${types.join(', ')}`);
        const taggedApiWork = (apiJson.works || []).find(w => String(w.tags || '').trim());
        log(taggedApiWork ? 'PASS' : 'FAIL', `At least one API work exposes tags: ${taggedApiWork ? taggedApiWork.tags : ''}`);
        const miniDemoWork = (apiJson.works || []).find(w => w.source_table === 'de_program' && w.link_name === '模拟预览' && /^\/mini-program-demo\.html\?/.test(w.link_other || ''));
        log(miniDemoWork ? 'PASS' : 'FAIL', 'Mini-program rows expose local demo links');
        const h5Works = (apiJson.works || []).filter(w => {
            if (w.source_table !== 'de_program') return false;
            try {
                return JSON.parse(w.source_meta || '{}').raw_type === '1';
            } catch (_) {
                return false;
            }
        });
        log(h5Works.length === 3 ? 'PASS' : 'FAIL', `H5 rows from original mini-program source: ${h5Works.length}`);
        const h5OrientationOk = h5Works.every(w => ['portrait', 'landscape'].includes(w.h5_orientation || ''));
        log(h5OrientationOk ? 'PASS' : 'FAIL', `H5 rows expose desktop orientation: ${h5Works.map(w => `${w.source_id}:${w.h5_orientation || ''}`).join(', ')}`);
        if (miniDemoWork) {
            await page.goto(`${BASE_URL}${miniDemoWork.link_other}`, { waitUntil: 'domcontentloaded', timeout: 15000 });
            await page.waitForSelector('.phone .screen', { timeout: 8000 });
            await page.waitForFunction(() => {
                const title = document.querySelector('#page-title')?.textContent.trim() || '';
                return title.length > 0;
            }, { timeout: 8000 });
            const demoTitle = await page.$eval('#page-title', el => el.textContent.trim());
            log(demoTitle === miniDemoWork.title ? 'PASS' : 'FAIL', `Mini-program demo renders: ${demoTitle}`);
            await page.goto(`${BASE_URL}${FRONT_PATH}`, { waitUntil: 'domcontentloaded', timeout: 15000 });
        }
        if (h5Works.length) {
            await page.waitForFunction(() => Array.isArray(window.WORKS_DATA) && window.WORKS_DATA.some(w => w.case_kind === 'h5'), { timeout: 8000 });
            const h5DirectState = await page.evaluate(() => {
                const card = document.querySelector('#main-works-grid .work-card.is-h5');
                const href = card ? card.getAttribute('href') || '' : '';
                return {
                    card: !!card,
                    tagName: card ? card.tagName : '',
                    href,
                    previewPath: href ? new URL(href, location.href).pathname : '',
                    hasRawUrl: href.indexOf('url=') !== -1,
                    hasShot: href.indexOf('shot=') !== -1
                };
            });
            log(h5DirectState.card && h5DirectState.tagName === 'A' && h5DirectState.previewPath === '/h5-preview.html' && h5DirectState.hasRawUrl && h5DirectState.hasShot ? 'PASS' : 'FAIL', `H5 cards link directly to phone preview: ${JSON.stringify(h5DirectState)}`);
            await page.goto(new URL(h5DirectState.href, BASE_URL).href, { waitUntil: 'domcontentloaded', timeout: 15000 });
            const h5PreviewState = await page.evaluate(() => {
                const frame = document.querySelector('#phone-frame');
                const rect = frame?.getBoundingClientRect();
                const qr = document.querySelector('#qr-image');
                const qrCard = document.querySelector('#qr-card');
                const info = document.querySelector('.preview-info');
                const qrSrc = qr ? qr.getAttribute('src') || '' : '';
                const qrRect = qrCard?.getBoundingClientRect();
                const infoRect = info?.getBoundingClientRect();
                return {
                    frame: !!frame,
                    iframe: !!document.querySelector('#h5-frame[src^="http"]'),
                    qr: !!qr,
                    qrSrc,
                    qrText: qrSrc ? new URL(qrSrc, location.href).searchParams.get('text') || '' : '',
                    bodyClass: document.body.className,
                    orientation: frame?.className || '',
                    width: rect ? Math.round(rect.width) : 0,
                    height: rect ? Math.round(rect.height) : 0,
                    phoneAboveQr: rect && qrRect ? rect.bottom <= qrRect.top : false,
                    phoneAboveInfo: rect && infoRect ? rect.bottom <= infoRect.top : false,
                    qrLeftOfInfo: qrRect && infoRect ? qrRect.right <= infoRect.left : false,
                    qrInfoSameRow: qrRect && infoRect ? Math.abs(qrRect.top - infoRect.top) < 24 : false,
                    ratio: rect ? Number((rect.width / rect.height).toFixed(2)) : 0,
                    frameBeforeDisplay: getComputedStyle(frame, '::before').display,
                    frameAfterDisplay: getComputedStyle(frame, '::after').display,
                    fallbackShot: !!document.querySelector('#fallback-shot[src]'),
                    fallbackFit: getComputedStyle(document.querySelector('#fallback-shot')).objectFit,
                    fallbackZIndex: getComputedStyle(document.querySelector('#fallback-shot')).zIndex,
                    iframePointerEvents: getComputedStyle(document.querySelector('#h5-frame')).pointerEvents
                };
            });
            log(h5PreviewState.frame && h5PreviewState.iframe && h5PreviewState.qr && h5PreviewState.qrSrc.startsWith('/api/qrcode.svg?text=') && /^https?:\/\//.test(h5PreviewState.qrText) && /is-(portrait|landscape)/.test(h5PreviewState.orientation) && h5PreviewState.width > 0 && h5PreviewState.height > 0 && (!/is-landscape/.test(h5PreviewState.orientation) || (h5PreviewState.ratio > 2 && /is-landscape-preview/.test(h5PreviewState.bodyClass) && h5PreviewState.phoneAboveQr && h5PreviewState.phoneAboveInfo && h5PreviewState.qrLeftOfInfo && h5PreviewState.qrInfoSameRow && h5PreviewState.frameBeforeDisplay === 'none' && h5PreviewState.frameAfterDisplay === 'none' && h5PreviewState.fallbackFit === 'cover' && h5PreviewState.fallbackZIndex === '2' && h5PreviewState.iframePointerEvents === 'none')) ? 'PASS' : 'FAIL', `H5 preview page constrains original link in phone frame with QR: ${JSON.stringify(h5PreviewState)}`);
            const qrResponse = await page.request.get(`${BASE_URL}/api/qrcode.svg?text=${encodeURIComponent(h5PreviewState.qrText)}`);
            const qrBody = qrResponse.ok() ? await qrResponse.text() : '';
            log(qrResponse.ok() && /<svg[\s\S]*<\/svg>/.test(qrBody) ? 'PASS' : 'FAIL', `/api/qrcode.svg renders SVG ${qrResponse.status()}`);
            const h5EnteredState = await page.evaluate(() => {
                document.querySelector('#fallback-shot')?.click();
                return {
                    entered: document.querySelector('#phone-frame')?.classList.contains('is-entered') || false,
                    fallbackDisplay: getComputedStyle(document.querySelector('#fallback-shot')).display,
                    iframePointerEvents: getComputedStyle(document.querySelector('#h5-frame')).pointerEvents,
                    iframeTransform: getComputedStyle(document.querySelector('#h5-frame')).transform
                };
            });
            log(h5EnteredState.entered && h5EnteredState.fallbackDisplay === 'none' && h5EnteredState.iframePointerEvents !== 'none' && h5EnteredState.iframeTransform !== 'none' ? 'PASS' : 'FAIL', `H5 preview cover enters interactive iframe: ${JSON.stringify(h5EnteredState)}`);
            await page.goto(`${BASE_URL}${FRONT_PATH}`, { waitUntil: 'domcontentloaded', timeout: 15000 });
        }

        const adminResponse = await page.request.get(`${BASE_URL}/admin/`);
        log(adminResponse.status() === 401 ? 'PASS' : 'FAIL', `/admin/ auth status ${adminResponse.status()}`);

        const adminAuthed = await page.request.get(`${BASE_URL}/admin/`, {
            headers: { Authorization: `Basic ${BASIC_AUTH}` }
        });
        log(adminAuthed.ok() ? 'PASS' : 'FAIL', `/admin/ authed status ${adminAuthed.status()}`);

        const adminUrl = BASE_URL.replace(/^http:\/\//, `http://${ADMIN_USER}:${ADMIN_PASS}@`) + '/admin/';
        await page.goto(adminUrl, { waitUntil: 'domcontentloaded', timeout: 15000 });
        await page.waitForFunction(() => document.querySelectorAll('#tag-suggestions .tag-suggestion').length > 0, { timeout: 8000 });
        const adminUiState = await page.evaluate(() => ({
            tagSuggestions: document.querySelectorAll('#tag-suggestions .tag-suggestion').length,
            tagInput: !!document.querySelector('#f-tags'),
            seriesPanel: !!document.querySelector('#series-list') && !!document.querySelector('#f-media_items') && !!document.querySelector('#series-file-input[multiple]'),
            typeOptions: Array.from(document.querySelectorAll('#f-type option')).map(option => option.value)
        }));
        log(adminUiState.tagInput && adminUiState.tagSuggestions >= 6 ? 'PASS' : 'FAIL', `Admin tag candidates: ${JSON.stringify(adminUiState)}`);
        log(adminUiState.seriesPanel ? 'PASS' : 'FAIL', 'Admin series media controls are present');
        log(adminUiState.typeOptions.join('|') === '互动开发|视觉设计|IP插画|视频影像|内容推文' ? 'PASS' : 'FAIL', `Admin type options: ${adminUiState.typeOptions.join(', ')}`);

        const adminWorksResponse = await page.request.get(`${BASE_URL}/api/admin/works?migrated=1&missing=cover`, {
            headers: { Authorization: `Basic ${BASIC_AUTH}` }
        });
        log(adminWorksResponse.ok() ? 'PASS' : 'FAIL', `/api/admin/works filtered status ${adminWorksResponse.status()}`);
        if (adminWorksResponse.ok()) {
            const adminWorksJson = await adminWorksResponse.json();
            log(Array.isArray(adminWorksJson.works) && Array.isArray(adminWorksJson.types) ? 'PASS' : 'FAIL', 'Admin works API returns rows and CMS type list');
        }

        const tagFilterResponse = await page.request.get(`${BASE_URL}/api/admin/works?tag=小程序`, {
            headers: { Authorization: `Basic ${BASIC_AUTH}` }
        });
        log(tagFilterResponse.ok() ? 'PASS' : 'FAIL', `/api/admin/works tag filter status ${tagFilterResponse.status()}`);
        if (tagFilterResponse.ok()) {
            const tagFilterJson = await tagFilterResponse.json();
            const tagRowsOk = (tagFilterJson.works || []).every(w => String(w.tags || '').includes('小程序'));
            log(tagRowsOk && (tagFilterJson.works || []).length > 0 ? 'PASS' : 'FAIL', `Admin tag filter returns tagged rows: ${(tagFilterJson.works || []).length}`);
        }

        const png = Buffer.from(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAFgwJ/lI0J7wAAAABJRU5ErkJggg==',
            'base64'
        );
        const uploadResponse = await page.request.post(`${BASE_URL}/api/upload`, {
            headers: { Authorization: `Basic ${BASIC_AUTH}` },
            multipart: {
                file: {
                    name: 'codex-smoke.png',
                    mimeType: 'image/png',
                    buffer: png
                }
            }
        });
        log(uploadResponse.ok() ? 'PASS' : 'FAIL', `/api/upload status ${uploadResponse.status()}`);

        let uploadedUrl = '';
        let createdId = '';
        if (uploadResponse.ok()) {
            const uploadJson = await uploadResponse.json();
            uploadedUrl = uploadJson.url;
            const createResponse = await page.request.post(`${BASE_URL}/api/works`, {
                headers: { Authorization: `Basic ${BASIC_AUTH}` },
                data: {
                    title: 'CODEX_UPLOAD_SMOKE_TEST_DELETE_ME<script>alert(1)</script>',
                    description: 'temporary smoke test <b>not html</b>',
                    type: '互动开发',
                    tags: '小红书, 抖音',
                    thumb_url: uploadedUrl,
                    media_items: [
                        { type: 'image', url: uploadedUrl, title: '系列图 1', caption: '<b>caption is data</b>' },
                        { type: 'image', url: uploadedUrl, title: '系列图 2' }
                    ],
                    link_other: '/mini-program-demo.html?source_table=de_program&source_id=999999',
                    link_name: '本地 demo',
                    h5_orientation: 'landscape',
                    project_name: 'Codex Smoke Project',
                    source_table: 'de_program',
                    source_id: '999999',
                    source_meta: '{"raw_type":"2","raw_label":"smoke"}',
                    sort_order: -9999,
                    enabled: 1
                }
            });
            log(createResponse.status() === 201 ? 'PASS' : 'FAIL', `/api/works create status ${createResponse.status()}`);
            if (createResponse.status() === 201) {
                const created = await createResponse.json();
                createdId = created.id;
                log(created.h5_orientation === 'landscape' ? 'PASS' : 'FAIL', `Created work stores H5 orientation: ${created.h5_orientation || ''}`);
                log(created.type === '互动开发' && created.project_name === 'Codex Smoke Project' && created.source_table === 'de_program' ? 'PASS' : 'FAIL', 'Created work stores CMS category, project, and migration fields');
                log(/小红书/.test(created.tags || '') && /抖音/.test(created.tags || '') ? 'PASS' : 'FAIL', `Created work stores tags: ${created.tags || ''}`);
                let createdSeries = [];
                try { createdSeries = JSON.parse(created.media_items || '[]'); } catch (_) {}
                log(createdSeries.length === 2 && createdSeries.every(item => item.type === 'image' && item.url === uploadedUrl) ? 'PASS' : 'FAIL', `Created work stores series media: ${created.media_items || ''}`);
                const updateResponse = await page.request.put(`${BASE_URL}/api/works/${createdId}`, {
                    headers: { Authorization: `Basic ${BASIC_AUTH}` },
                    data: {
                        title: 'CODEX_UPLOAD_SMOKE_TEST_UPDATED',
                        type: '视觉设计',
                        tags: '活动, 表情包',
                        enabled: 0,
                        project_name: 'Codex Smoke Project Updated',
                        source_meta: '<script>not executable</script>'
                    }
                });
                log(updateResponse.ok() ? 'PASS' : 'FAIL', `/api/works update status ${updateResponse.status()}`);
                if (updateResponse.ok()) {
                    const updated = await updateResponse.json();
                    log(updated.type === '视觉设计' && Number(updated.enabled) === 0 && updated.project_name === 'Codex Smoke Project Updated' ? 'PASS' : 'FAIL', 'Updated work stores category, disabled state, and project name');
                    log(/活动/.test(updated.tags || '') && /表情包/.test(updated.tags || '') ? 'PASS' : 'FAIL', `Updated work stores tags: ${updated.tags || ''}`);
                    let updatedSeries = [];
                    try { updatedSeries = JSON.parse(updated.media_items || '[]'); } catch (_) {}
                    log(updatedSeries.length === 2 ? 'PASS' : 'FAIL', `Updated work preserves series media: ${updated.media_items || ''}`);
                    let metaIsData = false;
                    try {
                        metaIsData = JSON.parse(updated.source_meta || '{}').raw_text === '<script>not executable</script>';
                    } catch (_) {}
                    log(metaIsData ? 'PASS' : 'FAIL', 'Invalid source_meta is preserved as JSON data, not executable markup');
                }
                const deleteResponse = await page.request.delete(`${BASE_URL}/api/works/${createdId}`, {
                    headers: { Authorization: `Basic ${BASIC_AUTH}` }
                });
                log(deleteResponse.ok() ? 'PASS' : 'FAIL', `/api/works delete status ${deleteResponse.status()}`);
            }
        }

        if (uploadedUrl && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(BASE_URL)) {
            const uploadedPath = path.join(__dirname, 'admin', 'uploads', path.basename(uploadedUrl));
            if (fs.existsSync(uploadedPath)) fs.unlinkSync(uploadedPath);
            log(!fs.existsSync(uploadedPath) ? 'PASS' : 'FAIL', 'Temporary upload file cleaned');
        }

        if (errors.length) {
            errors.forEach(error => log('FAIL', `Console/page error: ${error}`));
        } else {
            log('PASS', 'No console/page errors');
        }

        await page.close();
    } catch (err) {
        log('FAIL', `Test runner error: ${err.message}`);
    } finally {
        await browser.close();
    }

    console.log('\nPlaywright test report');
    console.log('='.repeat(50));
    results.forEach(r => console.log(r));
    console.log('='.repeat(50));

    process.exit(results.some(r => r.startsWith('[FAIL]')) ? 1 : 0);
})();
