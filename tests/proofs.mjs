import { launch, base, out, shot } from './browser.mjs';
import { renameSync } from 'node:fs';
import assert from 'node:assert/strict';
const browser = await launch();
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  p.setDefaultTimeout(7000);
  const q = (s) => p.locator(s).first(),
    wait = (t) => p.waitForTimeout(t);
  const go = async (url, selector = 'main h1') => {
    await p.goto(base + url);
    await p.waitForSelector(selector, { state: 'attached' });
    await wait(760);
  };
  const frame = async (n) => shot(p, n);
  const center = async (el) => {
    await el.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await wait(520);
  };
  const brand = async (name) => {
    const style = await p.addStyleTag({
      content:
        'html{filter:grayscale(1)}.site-brand,.site-header__chapter,.paper-opener__bar,.site-footer__brand,.hero-current,.clay-tray__tokens,.site-footer__cutout-wordmark,.about-studio-hero__lead,.site-footer__bottom-bar p,.clay-tray__stamp-badge{visibility:hidden}',
    });
    await frame('blind-' + name);
    await style.evaluate((el) => el.remove());
  };
  await go('/', 'canvas.ready');
  await frame('home');
  await q('.glass-index-trigger').click();
  await wait(470);
  await frame('navigation');
  await p.keyboard.press('Escape');
  assert(await q('.glass-index-trigger').evaluate((e) => e === document.activeElement));
  await center(q('.act-bridge'));
  await frame('bridge');
  for (const [n, i] of [
    ['01-02', 0],
    ['03-04', 2],
    ['05-06', 4],
    ['07-08', 6],
  ]) {
    const pair = p.locator('.paper-exhibit');
    await center(pair.nth(i));
    await frame('closed-' + n);
    for (let j = i; j < i + 2; j++) {
      await pair.nth(j).locator('.paper-exhibit__toggle').click();
      await wait(200);
      if (j === i) await frame('hinges-' + n);
    }
    await wait(750);
    await frame('opened-' + n);
  }
  await brand('box');
  await center(q('.site-footer'));
  await frame('footer');
  await go('/archive');
  await frame('archive');
  await brand('archive');
  await go('/about');
  await frame('about');
  await brand('about');
  for (const slug of [
    'seojun-arcade',
    'asterism-write',
    'time-thief',
    'dead-hide',
    'bingsu',
    'beat-factory',
    'beatline',
    'rift-shift',
  ]) {
    await go('/works/' + slug, '.work-detail');
    await frame(slug);
    if (slug === 'time-thief') await brand('detail');
    await q('.detail-plate-tab:not(.is-active)').click();
    await wait(500);
  }
  for (const tier of ['lite', 'balanced', 'high']) {
    await go('/?tier=' + tier + '&perf=1', 'canvas.ready');
    await p.waitForFunction(() => window.__SONA_STUDIO_STATS__);
    await wait(550);
    await frame(tier);
    assert.equal(await p.evaluate(() => window.__SONA_STUDIO_STATS__.qualityTier), tier);
  }
  await p.setViewportSize({ width: 844, height: 390 });
  await go('/', 'canvas.ready');
  await frame('landscape');
  await p.setViewportSize({ width: 320, height: 568 });
  await wait(520);
  await frame('small');
  await center(q('.paper-exhibit'));
  await frame('small-box');
  await p.setViewportSize({ width: 1440, height: 900 });
  await go('/?noripple=1', 'canvas.ready');
  await frame('noripple');
  await p.addStyleTag({ content: '.hero-current__overlay,.site-header,.act-bridge{visibility:hidden}' });
  await p.screenshot({
    path: out + 'glass.jpg',
    quality: 95,
    clip: { x: 316, y: 416, width: 630, height: 295 },
  });
  await p.screenshot({
    path: out + 'water.jpg',
    quality: 95,
    clip: { x: 40, y: 696, width: 1360, height: 200 },
  });
  await p.goto(base + '/?nohero=1');
  await p.addStyleTag({
    content:
      '.site-header{display:none}.paper-stage{background:#edece8}.paper-stage__camera{transform:none}.cover-print,.craft-accordion__panel-face,.flap-label,.clay-tray__stamp-badge{visibility:hidden}.clay-tray__board{background:#edece8}.craft-accordion__cover-hit:has(.cover-print){background:#ebe8d9}',
  });
  await q('.paper-exhibit__toggle').click();
  await wait(870);
  await p.locator('.paper-exhibit__toggle').nth(1).click();
  await wait(720);
  await p.addStyleTag({
    content:
      '.craft-accordion__center button{visibility:hidden}.clay-tray__tokens{width:96%}.clay-tray__slot{transform:none!important}',
  });
  await p.evaluate(() =>
    document.querySelectorAll('.clay-tray__tokens img').forEach((img, i) => {
      const src = ['star-blob', 'nib-pebble', 'stopwatch-pill', 'keyhole-stamp'][i];
      img.src = '/assets/print/' + src + '.webp';
      img.parentElement.style.maskImage = 'url(' + img.src + ')';
    }),
  );
  const targets = ['.paper-exhibit--folding-box .paper-stage', '.craft-accordion', '.clay-tray__tokens'];
  for (const [i, selector] of targets.entries()) {
    const el = q(selector);
    await center(el);
    if (i === 0) await p.addStyleTag({ content: '.craft-carton__insert{visibility:hidden}' });
    await shot(p, ['board', 'paper', 'clay'][i], el);
  }
  const ctx = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
    recordVideo: { dir: out, size: { width: 390, height: 844 } },
  });
  const page = await ctx.newPage();
  const video = page.video();
  await page.goto(base + '/');
  await page.waitForSelector('canvas.ready');
  await page.waitForTimeout(800);
  await page.touchscreen.tap(167, 565);
  await page.waitForTimeout(1050);
  await page.locator('.hero-enter').tap();
  await page.waitForTimeout(1350);
  await page.locator('.paper-exhibit__toggle').first().tap();
  await page.waitForTimeout(1050);
  await page.locator('.paper-exhibit__actions button').first().tap();
  await page.waitForTimeout(1250);
  await page.locator('.glass-index-trigger').tap();
  await page.waitForTimeout(1040);
  await ctx.close();
  renameSync(await video.path(), out + 'touch.webm');
} finally {
  await browser.close();
}
