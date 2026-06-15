const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const SHOULD_SCREENSHOT = process.env.POINTS_DEMO_SCREENSHOTS === '1';
const OUTPUT_DIR = path.join(__dirname, '..', 'outputs');

async function verify(sourceId) {
    const page = global.page;
    await page.goto(`http://127.0.0.1:3000/mini-program-demo.html?source_table=de_program&source_id=${sourceId}&v=points-verify-${Date.now()}`, {
        waitUntil: 'domcontentloaded'
    });

    const frame = page.frameLocator('#source-frame');
    if (SHOULD_SCREENSHOT) {
        await page.waitForLoadState('networkidle');
        fs.mkdirSync(OUTPUT_DIR, { recursive: true });
        await page.screenshot({ path: path.join(OUTPUT_DIR, `points-demo-${sourceId}-home.png`), fullPage: true });
    }
    await frame.locator('[data-activity="0"]').click();
    await frame.locator('[data-action="signup"]').click();
    const modalVisible = await frame.locator('.modal-mask.show').count();
    await frame.locator('[data-action="confirmSignup"]').click();
    await page.waitForFunction(
        (expectedPath) => document.querySelector('#mini-path')?.textContent === expectedPath,
        'pages/myActivity/myActivity',
        { timeout: 3000 }
    );
    const afterSignup = await page.locator('#mini-path').textContent();
    await frame.locator('[data-route="profile"]').click();
    await page.waitForFunction(
        (expectedPath) => document.querySelector('#mini-path')?.textContent === expectedPath,
        'pages/personalCenter/personalCenter',
        { timeout: 3000 }
    );
    if (SHOULD_SCREENSHOT) {
        await page.screenshot({ path: path.join(OUTPUT_DIR, `points-demo-${sourceId}-profile.png`), fullPage: true });
    }
    const afterProfile = await page.locator('#mini-path').textContent();

    const info = await page.evaluate(() => {
        const demoFrame = document.querySelector('#source-frame');
        const doc = demoFrame && demoFrame.contentDocument;
        return {
            title: document.querySelector('#page-title')?.textContent || '',
            nav: document.querySelector('#mini-nav-title')?.textContent || '',
            hasAuthModal: Boolean(doc && doc.querySelector('.getPhoneModel,.loginModel,.authModal')),
            text: doc ? doc.body.innerText.slice(0, 120) : ''
        };
    });

    return { sourceId, modalVisible, afterSignup, afterProfile, info };
}

(async () => {
    const browser = await chromium.launch({ headless: true });
    global.page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const results = [];
    for (const sourceId of [33, 41]) {
        results.push(await verify(sourceId));
    }
    await browser.close();
    console.log(JSON.stringify(results, null, 2));
})().catch((error) => {
    console.error(error);
    process.exit(1);
});
