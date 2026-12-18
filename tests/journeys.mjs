import { launch, base, out, shot } from './browser.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const b = await launch();
const log = [],
  errors = [];
const record = (...args) => {
  console.log(...args);
  log.push(args);
};
try {
  const ctx = await b.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  });
  const p = await ctx.newPage(),
    client = await ctx.newCDPSession(p);
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 150));
  });
  p.setDefaultTimeout(7500);
  const q = (s) => p.locator(s).first(),
    wait = (t) => p.waitForTimeout(t);
  const go = async (url, selector = 'main h1') => {
    await p.goto(base + url);
    await p.waitForSelector(selector, { state: 'attached' });
    await wait(450);
  };
  const frame = async (n) => shot(p, n);
  const center = async (el) => {
    await el.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await wait(550);
  };
  const touch = (type, x, y) =>
    client.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
    });
  const drag = async (x, y, dx, dy) => {
    await touch('touchStart', x, y);
    for (let i = 1; i <= 12; i++) {
      await touch('touchMove', x + (dx * i) / 12, y + (dy * i) / 12);
      await wait(20);
    }
    await touch('touchEnd', 0, 0);
  };
  await p.addInitScript(() => {
    window.paint = [];
    for (const type of ['largest-contentful-paint', 'layout-shift', 'event']) {
      new PerformanceObserver((list) => {
        for (const v of list.getEntries())
          window.paint.push([type, v.startTime, v.duration, v.value, v.hadRecentInput]);
      }).observe({ type, buffered: true, durationThreshold: 16 });
    }
  });
  await go('/', 'canvas.ready');
  await wait(1100);
  const stats = await p.evaluate(() => ({
    html: performance.getEntriesByType('navigation')[0].transferSize,
    entries: performance
      .getEntriesByType('resource')
      .map((r) => [r.name.split('/').pop(), r.transferSize, r.encodedBodySize]),
    paint: window.paint,
  }));
  record('network', stats);
  assert(
    !(await p.evaluate(() =>
      performance.getEntriesByType('resource').some((e) => !e.name.startsWith(location.origin)),
    )),
  );
  await frame('mobile');
  await drag(165, 548, 0, -240);
  await wait(650);
  assert(await p.evaluate(() => scrollY > 150));
  record('vertical pan', await p.evaluate(() => scrollY));
  const bingsu = p.locator('.paper-exhibit').filter({ hasText: '팍!빙수' });
  await center(bingsu);
  await frame('mobile-box');
  await bingsu.locator('.craft-carton__lid').tap();
  await wait(800);
  await bingsu.locator('.paper-exhibit__actions button').first().tap();
  await p.waitForSelector('.work-detail');
  await wait(620);
  await frame('mobile-detail');
  if (process.env.EXTERNAL) {
    const next = ctx.waitForEvent('page', { timeout: 15000 });
    await q('.btn--detail-primary').tap();
    const game = await next;
    await game.waitForLoadState('domcontentloaded');
    record('launch', game.url(), await game.title());
    assert(game.url().startsWith('https://snowbowl-bingsu-8dc029.gjmannn.chatgpt.site'));
    await game.close();
    await p.bringToFront();
  }
  await q('.detail-plate-tab:not(.is-active)').tap();
  await wait(470);
  await q('.paper-gallery__expand').tap();
  await p.waitForSelector('.lightbox');
  await p.setViewportSize({ width: 844, height: 390 });
  await wait(500);
  await frame('lightbox');
  await p.keyboard.press('ArrowRight');
  await p.keyboard.press('Escape');
  assert(await q('.paper-gallery__expand').evaluate((e) => document.activeElement === e));
  record('lightbox orientation + focus');
  await p.setViewportSize({ width: 1180, height: 820 });
  await go('/', 'canvas.ready');
  await wait(950);
  await frame('tablet-wide');
  await drag(521, 590, 170, -48);
  await frame('input');
  await wait(2200);
  await frame('recovery');
  await p.evaluate(() => (window.first = document.querySelector('canvas')));
  await center(q('.paper-exhibit'));
  await q('.paper-exhibit__toggle').tap();
  await p.setViewportSize({ width: 820, height: 1180 });
  await wait(900);
  assert(await p.evaluate(() => window.first === document.querySelector('canvas')));
  assert.equal(await q('.paper-exhibit').getAttribute('data-open'), 'true');
  await center(q('.paper-exhibit'));
  await frame('tablet-fold');
  await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await wait(900);
  await frame('tablet');
  record('rotation kept canvas and fold');
  await p.setViewportSize({ width: 390, height: 844 });
  await go('/archive');
  await q('input[type=search]').fill('2학년 7반');
  await p.waitForFunction(() => document.querySelectorAll('.poster-card').length === 3);
  await q('input[type=search]').fill('2학년 2반');
  await p.waitForFunction(() => document.querySelectorAll('.poster-card').length === 1);
  assert.equal(await q('.poster-card__creator').innerText(), '2학년 2반 안성주');
  await q('input[type=search]').fill('time');
  await p.locator('.paper-chip').filter({ hasText: '2학년 7반 최예진' }).first().tap();
  await wait(650);
  assert.equal(await p.locator('.poster-card').count(), 1);
  await center(q('.poster-card__media'));
  await frame('search');
  const before = await p.evaluate(() => [location.search, scrollY]);
  await q('.poster-card__media').tap();
  await p.waitForSelector('.print-plate', { state: 'attached' });
  await wait(130);
  await frame('transition');
  await p.waitForSelector('.work-detail');
  await wait(650);
  await p.goBack();
  await p.waitForSelector('.poster-card');
  await wait(600);
  const after = await p.evaluate(() => [location.search, scrollY]);
  record('archive return', before, after);
  assert.equal(after[0], before[0]);
  assert(Math.abs(after[1] - before[1]) < 4);
  assert.equal(await q('input[type=search]').inputValue(), 'time');
  await p.goForward();
  await p.waitForSelector('.work-detail');
  await p.goBack();
  await p.waitForSelector('.poster-card');
  await wait(550);
  assert.equal(await q('input[type=search]').inputValue(), 'time');
  await q('.archive-view-toggle button:last-child').tap();
  await wait(550);
  await frame('ledger');
  await client.send('Network.enable');
  await client.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 140,
    downloadThroughput: 180000,
    uploadThroughput: 90000,
  });
  await client.send('Network.setCacheDisabled', { cacheDisabled: true });
  await p.goto(base + '/', { waitUntil: 'domcontentloaded' });
  await q('.glass-index-trigger').tap();
  await wait(420);
  await frame('slow');
  record('slow menu before canvas', await p.locator('canvas.ready').count());
  await q('.glass-drawer__all').tap();
  await p.waitForSelector('.archive-collection');
  await client.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 0,
    downloadThroughput: -1,
    uploadThroughput: -1,
  });
  await client.send('Network.setCacheDisabled', { cacheDisabled: false });
  await p.setViewportSize({ width: 1024, height: 768 });
  for (let i = 0; i < 4; i++) {
    await q('.site-brand').tap();
    await p.waitForSelector('canvas.ready');
    await wait(460);
    await q('a[href="/archive"]').tap();
    await p.waitForSelector('.archive-collection');
    await wait(600);
    record(
      'cycle',
      i,
      await p.evaluate(() => [
        document.querySelectorAll('canvas').length,
        document.querySelectorAll('*').length,
      ]),
    );
  }
  await go('/?nohero=1');
  assert.equal(await p.locator('canvas').count(), 0);
  await frame('nohero');
  await q('.paper-exhibit__toggle').tap();
  await go('/?nowater=1', 'canvas.ready');
  await frame('dry');
  await q('.paper-exhibit__toggle').tap();
  assert.equal(await q('.paper-exhibit').getAttribute('data-open'), 'true');
  await go('/about');
  for (const token of await p.locator('.clay-tray button.tactile-clay').all()) await token.tap();
  await p.waitForSelector('.clay-tray.is-combined');
  await wait(550);
  await frame('pressed');
  await q('.about-manifesto__head button').tap();
  await wait(450);
  await frame('pamphlet');
  record('independence + clay');
  await go('/', 'canvas.ready');
  await p.evaluate(() => {
    window.ext = document
      .querySelector('canvas')
      .getContext('webgl2')
      .getExtension('WEBGL_lose_context');
    window.ext.loseContext();
  });
  await wait(300);
  await p.evaluate(() => window.ext.restoreContext());
  await p.waitForSelector('canvas.ready');
  await wait(350);
  await p.evaluate(() => window.ext.loseContext());
  await p.waitForSelector('canvas', { state: 'detached' });
  await frame('context-loss');
  record('context recovery and repeated loss fallback');
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await go('/');
  assert.equal(await p.locator('canvas').count(), 0);
  await frame('reduced');
  await q('.paper-exhibit__toggle').tap();
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  await p.addInitScript(() => {
    const native = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, ...a) {
      return t.includes('webgl') ? null : native.call(this, t, ...a);
    };
  });
  await go('/');
  await wait(750);
  assert.equal(await p.locator('canvas').count(), 0);
  await frame('webgl-off');
  await q('.paper-exhibit__toggle').tap();
  record('reduced and blocked WebGL');
  record('errors', errors);
  assert.deepEqual(
    errors.filter((s) => !s.includes('WebGL') && !s.includes('ERR_ABORTED')),
    [],
  );
} finally {
  fs.writeFileSync(out + 'journeys.json', JSON.stringify(log, null, 2));
  await b.close();
}
