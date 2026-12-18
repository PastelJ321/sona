import { chromium, firefox, webkit } from 'playwright';
export const engine = process.env.ENGINE || 'chrome';
export const base = process.env.BASE || 'http://127.0.0.1:4173';
export const out = process.env.OUT_DIR || 'docs/expansion/';
export const launch = () =>
  engine === 'chrome'
    ? chromium.launch({ channel: 'chrome' })
    : { firefox, webkit, chromium }[engine].launch();
export async function shot(page, name, locator = page) {
  await page.evaluate(() => document.fonts.ready);
  await locator.screenshot({ path: out + name + '.jpg', quality: 91, scale: 'css' });
}
