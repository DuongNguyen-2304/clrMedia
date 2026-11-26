const { chromium } = require('playwright');
(async () => {
    const browser = await chromium.launch({ channel: 'chrome', headless: true });
    const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
    await page.goto('http://127.0.0.1:7860/app/');
    await page.waitForTimeout(3000);
    const tab = page.locator('button:has-text("Tải Video")');
    await tab.click();
    await page.waitForTimeout(1000);
    await page.screenshot({ path: 'C:/Users/Admin/.gemini/antigravity/brain/88743f49-6919-4bb0-803d-e8b098528b4c/downloader_tab_fixed.png' });
    await browser.close();
    console.log('Downloader tab screenshot captured successfully!');
})();
