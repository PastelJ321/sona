import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const devBase = process.env.DEV_BASE || 'http://127.0.0.1:5180';
const browser = await chromium.launch({ channel: 'chrome' });

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.error('[browser]', msg.text());
  });
  page.on('pageerror', (err) => console.error('[pageerror]', err));

  await page.goto(`${devBase}/tests/render-assets.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__RENDER_READY__ === true, { timeout: 15000 });

  const assets = await page.evaluate(() => window.__RENDER_CANONICAL_ASSETS__());
  for (const [id, dataUrl] of Object.entries(assets)) {
    const base64 = dataUrl.split(',')[1];
    const buf = Buffer.from(base64, 'base64');
    const dest = `public/assets/print/${id}.webp`;
    writeFileSync(dest, buf);
    console.log(`Rendered ${dest} (${(buf.length / 1024).toFixed(1)} KB)`);
  }
} finally {
  await browser.close();
}
