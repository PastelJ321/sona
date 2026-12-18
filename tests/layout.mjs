import { base, engine, launch, out } from './browser.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const sizes = [
  [320, 568],
  [360, 800],
  [375, 667],
  [390, 844],
  [393, 852],
  [430, 932],
  [844, 390],
  [512, 944],
  [600, 960],
  [690, 960],
  [768, 1024],
  [820, 1180],
  [834, 1194],
  [1024, 768],
  [1024, 1366],
  [1180, 820],
  [1194, 834],
  [1366, 1024],
  [1280, 720],
  [1440, 900],
  [1920, 1080],
  [2560, 1440],
  [2560, 1080],
];
const b = await launch();
const issues = [],
  tested = [];
try {
  const p = await b.newPage({ reducedMotion: 'reduce', hasTouch: true });
  p.setDefaultTimeout(7000);
  p.on('pageerror', (e) => issues.push(e.message));
  for (const path of [
    '/',
    '/archive',
    '/about',
    ...[
      'seojun-arcade',
      'asterism-write',
      'time-thief',
      'dead-hide',
      'bingsu',
      'beat-factory',
      'beatline',
      'rift-shift',
    ].map((s) => '/works/' + s),
  ]) {
    await p.goto(base + path);
    await p.waitForSelector('main h1', { state: 'attached' });
    await p.evaluate(() => document.fonts.ready);
    if (path === '/') await p.locator('.act-section-head__right button').first().click();
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height });
      await p.waitForFunction((w) => innerWidth === w, width);
      await p.waitForTimeout(60);
      const errors = await p.evaluate(async () => {
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const errors = [];
        if (document.documentElement.scrollWidth > innerWidth + 1)
          errors.push('overflow ' + document.documentElement.scrollWidth);
        const selectors =
          'main h1, .edition-tabs button, .site-nav__link, .glass-index-trigger,.hero-enter, .work-detail-actions a, .paper-exhibit__actions .btn, .paper-exhibit__toggle, .paper-chip, .print-plate, .paper-stage, .site-footer__cutout-wordmark, .glass-search-box, .archive-view-toggle, .detail-gallery, .clay-tray__tokens, .poster-card__media';
        for (const el of document.querySelectorAll(selectors)) {
          const r = el.getBoundingClientRect();
          if (!r.width || el.classList.contains('sr-only')) continue;
          if (r.left < -2 || r.right > innerWidth + 2)
            errors.push(el.className + ' bounds ' + [r.left, r.right].map(Math.round));
          if (el.matches('a,button') && r.height < 43.9)
            errors.push(el.className + ' height ' + r.height);
        }
        const credits = {
          'seojun-arcade': '2학년 7반 염서준',
          'asterism-write': '2학년 2반 안성주',
          'time-thief': '2학년 7반 최예진',
          bingsu: '2학년 김은서',
          'beat-factory': '2학년 김은서',
          beatline: '2학년 김은서',
          'rift-shift': '2학년 김은서',
          'dead-hide': '2학년 7반 최예진',
        };
        const creditSelector =
          {
            '/': '.paper-exhibit__creator',
            '/archive': '.poster-card__creator',
            '/about': '.creator-slip__name',
          }[location.pathname] ?? '.work-detail-creator-card strong';
        const wanted = credits[location.pathname.split('/').pop()];
        const expected =
          location.pathname === '/'
            ? [credits.bingsu]
            : wanted
              ? [wanted]
              : [...new Set(Object.values(credits))];
        const visible = [...document.querySelectorAll(creditSelector)]
          .filter((el) => el.getBoundingClientRect().width && el.scrollWidth <= el.clientWidth + 1)
          .map((el) => el.innerText.trim());
        for (const credit of expected) {
          if (!visible.includes(credit)) errors.push('Missing or clipped credit ' + credit);
        }
        return errors;
      });
      if (errors.length) issues.push({ path, width, height, errors });
      tested.push([path, width, height]);
    }
  }
  for (const n of [0, 1, 4, 10, 25, 50]) {
    await p.goto(base + '/archive?fixture=' + n);
    await p.waitForSelector('.archive-collection');
    assert.equal(await p.locator('.poster-card').count(), n);
  }
  await p.locator('.poster-card__media').first().click();
  await p.waitForSelector('.detail-poster-fallback-wrap');
  await p.goto(base + '/works/invalid');
  await p.waitForSelector('.not-found-card');
  console.log(engine, b.version(), tested.length, issues.length, issues.slice(0, 5));
  fs.writeFileSync(out + engine + '.json', JSON.stringify({ browser: b.version(), tested, issues }));
  assert.equal(issues.length, 0);
} finally {
  await b.close();
}
