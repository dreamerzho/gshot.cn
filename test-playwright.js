const { chromium } = require('playwright');

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

(async () => {
    const browser = await chromium.launch({ headless: true });
    const results = [];

    function log(type, msg) {
        results.push(`[${type}] ${msg}`);
    }

    try {
        const page = await browser.newPage();
        const errors = [];
        page.on('pageerror', err => errors.push(err.message));
        page.on('console', msg => {
            if (msg.type() === 'error') errors.push(msg.text());
        });

        await page.goto(`${BASE_URL}/Untitled-1.html`, { waitUntil: 'domcontentloaded', timeout: 15000 });
        await page.waitForTimeout(1000);

        const title = await page.title();
        log('PASS', `Front page loaded: ${title}`);

        const worksSection = await page.$('#works');
        log(worksSection ? 'PASS' : 'FAIL', 'Works section is present');

        const mainCards = await page.$$('#main-works-grid .work-card');
        log(mainCards.length > 0 ? 'PASS' : 'FAIL', `Main work cards: ${mainCards.length}`);

        const tags = await page.$$('#main-filter-tags .filter-tag');
        log(tags.length > 0 ? 'PASS' : 'FAIL', `Filter tags: ${tags.length}`);
        if (tags.length > 1) {
            await tags[1].click();
            await page.waitForTimeout(300);
            const activeText = await page.$eval('#main-filter-tags .filter-tag.active', el => el.textContent.trim());
            log('PASS', `Filter click works: ${activeText}`);
        }

        const apiResponse = await page.request.get(`${BASE_URL}/api/works`);
        log(apiResponse.ok() ? 'PASS' : 'FAIL', `/api/works status ${apiResponse.status()}`);
        const apiJson = await apiResponse.json();
        log(Array.isArray(apiJson.works) ? 'PASS' : 'FAIL', `/api/works total ${apiJson.total}`);

        const adminResponse = await page.request.get(`${BASE_URL}/admin/`);
        log(adminResponse.status() === 401 ? 'PASS' : 'FAIL', `/admin/ auth status ${adminResponse.status()}`);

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
