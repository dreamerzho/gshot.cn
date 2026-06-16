const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const FRONT_PATH = process.env.FRONT_PATH || '/index.html';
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
        const frontPolishState = await page.evaluate(() => {
            const cards = Array.from(document.querySelectorAll('#main-works-grid .work-card')).slice(0, 12);
            const duplicateTagCards = cards.filter(card => {
                const tagGroups = [
                    Array.from(card.querySelectorAll('.work-cover-tags .work-tag')).map(el => el.textContent.trim()),
                    Array.from(card.querySelectorAll('.work-tags .work-tag')).map(el => el.textContent.trim())
                ];
                return tagGroups.some(tags => tags.length !== new Set(tags.map(tag => tag.toLowerCase())).size);
            }).map(card => card.querySelector('.work-title')?.textContent.trim() || '');
            const text = document.body.innerText;
            const h5Card = document.querySelector('#main-works-grid .work-card.is-h5 .work-img-wrap');
            const h5BadgeContent = h5Card ? getComputedStyle(h5Card, '::after').content : '';
            return {
                duplicateTagCards,
                h5BadgeContent,
                hasMigrationText: text.includes('由小程序原案例库迁移'),
                hasSourceIdText: text.includes('source_id='),
                hasDevPreviewText: /微信环境|跨域策略|后续如/.test(text)
            };
        });
        log(frontPolishState.duplicateTagCards.length === 0 && frontPolishState.h5BadgeContent !== '"H5"' && !frontPolishState.hasMigrationText && !frontPolishState.hasSourceIdText && !frontPolishState.hasDevPreviewText
            ? 'PASS'
            : 'FAIL',
            `Front polish text and tags: ${JSON.stringify(frontPolishState)}`);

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

        const interactiveSlotState = await page.evaluate(() => {
            const items = Array.from(document.querySelectorAll('#interactive-list .interactive-item'));
            return items.map(item => ({
                type: item.querySelector('.interactive-type')?.textContent.trim() || '',
                title: item.querySelector('.interactive-title')?.textContent.trim() || '',
                desc: item.querySelector('.interactive-desc')?.textContent.trim() || '',
                link: item.getAttribute('data-link') || '',
                video: item.getAttribute('data-video') || '',
                mockupBg: getComputedStyle(item.querySelector('.mockup')).backgroundImage || ''
            }));
        });
        const interactiveSlotOk =
            /q97b032d43d8dc95c02/.test(interactiveSlotState[0]?.link || '') &&
            /h5-fission-preview\.jpg/.test(interactiveSlotState[0]?.mockupBg || '') &&
            /9a85a9c3a98b54ce/.test(interactiveSlotState[1]?.link || '') &&
            /h5-sales-office-preview\.jpg/.test(interactiveSlotState[1]?.mockupBg || '') &&
            !(interactiveSlotState[1]?.video || '') &&
            /source_id=33/.test(decodeURIComponent(interactiveSlotState[2]?.link || '')) &&
            /mini-shangpin-preview\.jpg/.test(interactiveSlotState[2]?.mockupBg || '') &&
            /source_appid=wx1833c91e8b9583b4/.test(decodeURIComponent(interactiveSlotState[3]?.link || '')) &&
            /mini-gongfu-preview\.jpg/.test(interactiveSlotState[3]?.mockupBg || '') &&
            /cba6fb9838b23b8e02/.test(interactiveSlotState[4]?.link || '') &&
            /h5-appointment-preview\.jpg/.test(interactiveSlotState[4]?.mockupBg || '');
        log(interactiveSlotOk ? 'PASS' : 'FAIL', `Interactive section slots: ${JSON.stringify(interactiveSlotState)}`);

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
        const miniProgramWorks = (apiJson.works || []).filter(w => {
            if (w.source_table !== 'de_program') return false;
            try {
                return JSON.parse(w.source_meta || '{}').raw_type === '2';
            } catch (_) {
                return false;
            }
        });
        const h5TagOk = h5Works.length > 0 && h5Works.every(w => /(^|[,，、\s])H5($|[,，、\s])/i.test(w.tags || ''));
        const miniTagOk = miniProgramWorks.length > 0 && miniProgramWorks.every(w => /(^|[,，、\s])小程序($|[,，、\s])/.test(w.tags || ''));
        log(h5TagOk && miniTagOk ? 'PASS' : 'FAIL', `Interactive tags distinguish H5 and mini-program: H5=${h5Works.map(w => `${w.source_id}:${w.tags || ''}`).join(' | ')}; Mini=${miniProgramWorks.map(w => `${w.source_id}:${w.tags || ''}`).join(' | ')}`);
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
        const estateDemoCases = [
            { sourceId: '34', kind: 'yingyuegu' },
            { sourceId: '35', kind: 'renheng' },
            { sourceId: '42', kind: 'rui' }
        ];
        for (const item of estateDemoCases) {
            await page.goto(`${BASE_URL}/mini-program-demo.html?source_table=de_program&source_id=${item.sourceId}`, { waitUntil: 'domcontentloaded', timeout: 15000 });
            await page.waitForSelector('#source-frame', { timeout: 8000 });
            await page.waitForFunction(() => {
                const frame = document.querySelector('#source-frame');
                return frame && frame.contentDocument && frame.contentDocument.body && frame.contentDocument.body.dataset.demoKind;
            }, { timeout: 8000 });
            const demoState = await page.evaluate(() => {
                const frame = document.querySelector('#source-frame');
                const doc = frame && frame.contentDocument;
                return {
                    title: document.querySelector('#page-title')?.textContent.trim() || '',
                    path: document.querySelector('#mini-path')?.textContent.trim() || '',
                    kind: doc?.body?.dataset?.demoKind || '',
                    hasNav: Boolean(doc?.querySelector('.nav')),
                    hasHero: Boolean(doc?.querySelector('.hero img'))
                };
            });
            log(demoState.kind === item.kind && demoState.hasNav && demoState.hasHero ? 'PASS' : 'FAIL', `Estate mini demo ${item.sourceId}: ${JSON.stringify(demoState)}`);
        }
        await page.goto(`${BASE_URL}/mini-program-demo.html?source_appid=wx1833c91e8b9583b4&title=${encodeURIComponent('共富小程序')}&project=${encodeURIComponent('共富小程序')}`, { waitUntil: 'domcontentloaded', timeout: 15000 });
        await page.waitForSelector('#source-frame', { timeout: 8000 });
        await page.waitForFunction(() => {
            const frame = document.querySelector('#source-frame');
            const body = frame && frame.contentDocument && frame.contentDocument.body;
            return body && body.dataset.demoKind === 'gongfu-cloud';
        }, { timeout: 8000 });
        const sourceAppidDemoState = await page.evaluate(() => ({
            title: document.querySelector('#page-title')?.textContent.trim() || '',
            appid: document.querySelector('#mini-appid')?.textContent.trim() || '',
            project: document.querySelector('#source-project')?.textContent.trim() || '',
            hasFrameBody: Boolean(document.querySelector('#source-frame')?.contentDocument?.body),
            kind: document.querySelector('#source-frame')?.contentDocument?.body?.dataset?.demoKind || '',
            hasSourceSections: document.querySelector('#source-frame')?.contentDocument?.querySelectorAll('.password_card, .notice, .product_card, .iptCon_1').length || 0,
            hasNav: Boolean(document.querySelector('#source-frame')?.contentDocument?.querySelector('.mp-nav')),
            hasTemplateJunk: /\}\}|wx:|rpx/.test(document.querySelector('#source-frame')?.contentDocument?.body?.innerText || '')
        }));
        log(
            sourceAppidDemoState.appid === 'wx1833c91e8b9583b4' &&
            sourceAppidDemoState.hasFrameBody &&
            sourceAppidDemoState.kind === 'gongfu-cloud' &&
            sourceAppidDemoState.hasNav &&
            sourceAppidDemoState.hasSourceSections > 0 &&
            !sourceAppidDemoState.hasTemplateJunk
                ? 'PASS'
                : 'FAIL',
            `Source-index Gongfu mini demo opens by appid without template junk: ${JSON.stringify(sourceAppidDemoState)}`
        );
        await page.goto(`${BASE_URL}/mini-program-demo.html?source_table=de_program&source_id=33&path=${encodeURIComponent('pages/h5/h5')}`, { waitUntil: 'domcontentloaded', timeout: 15000 });
        await page.waitForFunction(() => {
            const frame = document.querySelector('#source-frame');
            const doc = frame && frame.contentDocument;
            return doc && doc.querySelector('[data-action="invite"]');
        }, { timeout: 8000 });
        const referralPosterState = await page.evaluate(() => {
            const doc = document.querySelector('#source-frame')?.contentDocument;
            doc.querySelector('[data-action="invite"]')?.click();
            return {
                poster: Boolean(doc.querySelector('.poster-card')),
                code: doc.querySelector('.poster-code strong')?.textContent.trim() || '',
                actions: Array.from(doc.querySelectorAll('.poster-actions button')).map(el => el.textContent.trim())
            };
        });
        log(referralPosterState.poster && referralPosterState.code === 'SPH-2026' && referralPosterState.actions.length === 2 ? 'PASS' : 'FAIL', `Referral poster action opens mock poster: ${JSON.stringify(referralPosterState)}`);
        await page.goto(`${BASE_URL}${FRONT_PATH}`, { waitUntil: 'domcontentloaded', timeout: 15000 });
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
            const h5PreviewCopyState = await page.evaluate(() => {
                const text = document.body.innerText;
                return {
                    meta: Array.from(document.querySelectorAll('#preview-meta span')).map(el => el.textContent.trim()),
                    note: document.querySelector('.preview-note')?.textContent.trim() || '',
                    hasSourceIdText: text.includes('source_id='),
                    hasDevPreviewText: /微信环境|跨域策略|兜底|该页面用于/.test(text)
                };
            });
            log(!h5PreviewCopyState.hasSourceIdText && !h5PreviewCopyState.hasDevPreviewText && h5PreviewCopyState.note.length > 0
                ? 'PASS'
                : 'FAIL',
                `H5 preview visitor copy: ${JSON.stringify(h5PreviewCopyState)}`);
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
            const appointmentRawUrl = 'https://h5.g-shot.cn/html/cba6fb9838b23b8e02/';
            const appointmentUrl = `${BASE_URL}/h5-preview.html?url=${encodeURIComponent(appointmentRawUrl)}&title=${encodeURIComponent('来访登记预约系统')}&project=${encodeURIComponent('来访登记')}&orientation=portrait`;
            await page.goto(appointmentUrl, { waitUntil: 'domcontentloaded', timeout: 15000 });
            const appointmentLinkState = await page.evaluate(() => {
                const frame = document.querySelector('#h5-frame');
                return {
                    localSim: document.querySelector('#phone-frame')?.classList.contains('is-local-sim') || false,
                    title: document.querySelector('#preview-title')?.textContent.trim() || '',
                    note: document.querySelector('.preview-note')?.textContent.trim() || '',
                    remoteSrc: frame.getAttribute('src') || ''
                };
            });
            log(!appointmentLinkState.localSim && appointmentLinkState.remoteSrc === appointmentRawUrl ? 'PASS' : 'FAIL', `Appointment H5 keeps original source URL: ${JSON.stringify(appointmentLinkState)}`);
            const salesOfficeRawUrl = 'https://h5.g-shot.cn/html/9a85a9c3a98b54ce/';
            const salesOfficePreviewUrl = `${BASE_URL}/h5-preview.html?url=${encodeURIComponent(salesOfficeRawUrl)}&title=${encodeURIComponent('线上售楼处')}&project=${encodeURIComponent('线上售楼处')}&orientation=portrait`;
            await page.goto(salesOfficePreviewUrl, { waitUntil: 'domcontentloaded', timeout: 15000 });
            const vrTakeoverState = await page.evaluate(() => {
                const hotspot = document.querySelector('#vr-video-hotspot');
                hotspot?.click();
                const modal = document.querySelector('#preview-video-modal');
                const player = document.querySelector('#preview-video-player');
                return {
                    remoteSrc: document.querySelector('#h5-frame')?.getAttribute('src') || '',
                    hasHotspot: !!hotspot && getComputedStyle(hotspot).display !== 'none',
                    modalActive: modal?.classList.contains('active') || false,
                    playerSrc: player?.getAttribute('src') || ''
                };
            });
            log(vrTakeoverState.remoteSrc === salesOfficeRawUrl && vrTakeoverState.hasHotspot && vrTakeoverState.modalActive && /assets\/site\/videos\/vr-house-preview\.mp4/.test(vrTakeoverState.playerSrc)
                ? 'PASS'
                : 'FAIL',
                `Sales office H5 keeps original UI and VR opens video: ${JSON.stringify(vrTakeoverState)}`);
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
            featuredControls: !!document.querySelector('#f-featured_enabled') && !!document.querySelector('#f-featured_rank') && !!document.querySelector('#f-published_at') && !!document.querySelector('#f-display_score[readonly]'),
            typeOptions: Array.from(document.querySelectorAll('#f-type option')).map(option => option.value)
        }));
        log(adminUiState.tagInput && adminUiState.tagSuggestions >= 6 ? 'PASS' : 'FAIL', `Admin tag candidates: ${JSON.stringify(adminUiState)}`);
        log(adminUiState.seriesPanel ? 'PASS' : 'FAIL', 'Admin series media controls are present');
        log(adminUiState.featuredControls ? 'PASS' : 'FAIL', 'Admin featured and auto-score controls are present');
        log(adminUiState.typeOptions.join('|') === '互动开发|视觉设计|IP插画|视频影像|内容推文' ? 'PASS' : 'FAIL', `Admin type options: ${adminUiState.typeOptions.join(', ')}`);

        const adminWorksResponse = await page.request.get(`${BASE_URL}/api/admin/works?migrated=1&missing=cover`, {
            headers: { Authorization: `Basic ${BASIC_AUTH}` }
        });
        log(adminWorksResponse.ok() ? 'PASS' : 'FAIL', `/api/admin/works filtered status ${adminWorksResponse.status()}`);
        if (adminWorksResponse.ok()) {
            const adminWorksJson = await adminWorksResponse.json();
            log(Array.isArray(adminWorksJson.works) && Array.isArray(adminWorksJson.types) ? 'PASS' : 'FAIL', 'Admin works API returns rows and CMS type list');
        }

        const tagFilterResponse = await page.request.get(`${BASE_URL}/api/admin/works?tag=互动开发`, {
            headers: { Authorization: `Basic ${BASIC_AUTH}` }
        });
        log(tagFilterResponse.ok() ? 'PASS' : 'FAIL', `/api/admin/works tag filter status ${tagFilterResponse.status()}`);
        if (tagFilterResponse.ok()) {
            const tagFilterJson = await tagFilterResponse.json();
            const tagRowsOk = (tagFilterJson.works || []).every(w => String(w.tags || '').includes('互动开发'));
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
                    featured_enabled: 1,
                    featured_rank: 2,
                    published_at: '2026-06-15',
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
                log(Number(created.featured_enabled) === 1 && Number(created.featured_rank) === 2 && created.published_at === '2026-06-15' && Number(created.display_score) > 0 ? 'PASS' : 'FAIL', `Created work stores featured fields and auto score: ${JSON.stringify({ featured_enabled: created.featured_enabled, featured_rank: created.featured_rank, published_at: created.published_at, display_score: created.display_score })}`);
                let createdSeries = [];
                try { createdSeries = JSON.parse(created.media_items || '[]'); } catch (_) {}
                log(createdSeries.length === 2 && createdSeries.every(item => item.type === 'image' && item.url === uploadedUrl) ? 'PASS' : 'FAIL', `Created work stores series media: ${created.media_items || ''}`);
                const updateResponse = await page.request.put(`${BASE_URL}/api/works/${createdId}`, {
                    headers: { Authorization: `Basic ${BASIC_AUTH}` },
                    data: {
                        title: 'CODEX_UPLOAD_SMOKE_TEST_UPDATED',
                        type: '视觉设计',
                        tags: '活动, 表情包',
                        featured_enabled: 0,
                        featured_rank: 5,
                        enabled: 0,
                        project_name: 'Codex Smoke Project Updated',
                        source_meta: '<script>not executable</script>'
                    }
                });
                log(updateResponse.ok() ? 'PASS' : 'FAIL', `/api/works update status ${updateResponse.status()}`);
                if (updateResponse.ok()) {
                    const updated = await updateResponse.json();
                    log(updated.type === '视觉设计' && Number(updated.enabled) === 0 && updated.project_name === 'Codex Smoke Project Updated' ? 'PASS' : 'FAIL', 'Updated work stores category, disabled state, and project name');
                    log(Number(updated.featured_enabled) === 0 && Number(updated.featured_rank) === 0 && Number.isFinite(Number(updated.display_score)) ? 'PASS' : 'FAIL', `Updated work clears featured rank and recalculates score: ${JSON.stringify({ featured_enabled: updated.featured_enabled, featured_rank: updated.featured_rank, display_score: updated.display_score })}`);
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

        try {
            execFileSync(process.execPath, [path.join(__dirname, 'tools', 'build_presentation_package.js')], {
                cwd: __dirname,
                stdio: 'pipe',
                timeout: 120000
            });
            const presentationDir = path.join(__dirname, 'dist', 'presentation');
            const presentationHtml = path.join(presentationDir, 'index.html');
            const presentationDataPath = path.join(presentationDir, 'data', 'presentation-data.json');
            const packageFilesExist = fs.existsSync(presentationHtml) && fs.existsSync(presentationDataPath) && fs.existsSync(path.join(presentationDir, 'README.html'));
            log(packageFilesExist ? 'PASS' : 'FAIL', 'Presentation package files generated');
            const presentationData = JSON.parse(fs.readFileSync(presentationDataPath, 'utf8'));
            const categoryCountsOk = Array.isArray(presentationData.categories) && presentationData.categories.length === 5 && presentationData.categories.every(cat => Array.isArray(cat.cases) && cat.cases.length <= 6);
            log(categoryCountsOk ? 'PASS' : 'FAIL', `Presentation category limits: ${JSON.stringify((presentationData.categories || []).map(cat => [cat.name, (cat.cases || []).length]))}`);
            const packageText = fs.readFileSync(presentationHtml, 'utf8') + fs.readFileSync(presentationDataPath, 'utf8');
            const noAbsoluteWindowsPaths = !/(^|[^a-z])[A-Z]:[\\/]/i.test(packageText);
            const noRuntimeApiCalls = !/\/api\/works|\/api\/qrcode\.svg|\/api\/admin/.test(packageText);
            log(noAbsoluteWindowsPaths && noRuntimeApiCalls ? 'PASS' : 'FAIL', 'Presentation package avoids absolute paths and runtime APIs');
            await page.goto('file:///' + presentationHtml.replace(/\\/g, '/'), { waitUntil: 'domcontentloaded', timeout: 15000 });
            const presentationState = await page.evaluate(() => ({
                title: document.title,
                cards: document.querySelectorAll('.case-card').length,
                sceneSlots: document.querySelectorAll('.interactive-item .mockup').length,
                sceneQrs: document.querySelectorAll('.interactive-item .scene-qr img').length,
                sceneCovers: Array.from(document.querySelectorAll('.interactive-item .mockup')).filter(el => getComputedStyle(el).backgroundImage !== 'none').length,
                sections: Array.from(document.querySelectorAll('section[id]')).map(section => section.id),
                remoteMedia: Array.from(document.querySelectorAll('img[src], video[src]')).filter(el => /^https?:\/\//i.test(el.getAttribute('src') || '')).length
            }));
            const presentationOfflineOk = presentationState.cards > 0 &&
                presentationState.sceneSlots === 5 &&
                presentationState.sceneQrs === 5 &&
                presentationState.sceneCovers === 5 &&
                presentationState.sections.includes('cases') &&
                presentationState.remoteMedia === 0;
            log(presentationOfflineOk ? 'PASS' : 'FAIL', `Presentation file opens offline: ${JSON.stringify(presentationState)}`);
        } catch (error) {
            log('FAIL', `Presentation package build/test failed: ${error.message}`);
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
