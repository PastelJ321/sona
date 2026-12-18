import { launch, base, shot } from './browser.mjs';
import assert from 'node:assert/strict';
const browser = await launch();
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  });
  p.setDefaultTimeout(6500);
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('request', (req) => {
    if (req.url().includes('chatgpt.site')) errors.push('early external request');
  });
  await p.goto(base + '/');
  const q = (s) => p.locator(s);
  assert.equal(await q('.glass-drawer__work-item').count(), 8);
  assert.equal(await q('.site-footer__creator').count(), 8);
  assert.equal(await q('.exhibition-tabs').count(), 0);
  assert.deepEqual(await q('.paper-exhibit__index').allTextContents(), ['01','02','03','04','05','06','07','08']);
  assert.equal(await q('.act-collection .poster-card').count(), 8);
  assert.equal(await q('.paper-exhibit__creator').first().innerText(), '2학년 7반 염서준');
  assert.equal(await q('.paper-exhibit__creator').last().innerText(), '2학년 김은서');
  await p.goto(base + '/archive');
  const count = async (n) => {
    await p.waitForFunction((n) => document.querySelectorAll('.poster-card').length === n, n);
  };
  await count(8);
  const state = q('.edition-tabs button');
  for (const [i, n] of [
    [1, 5],
    [2, 1],
    [3, 2],
    [0, 8],
  ]) {
    await state.nth(i).tap();
    await count(n);
  }
  await q('.paper-chip').filter({ hasText: '김은서' }).tap();
  await count(4);
  await q('select').first().selectOption('title-asc');
  await q('.archive-view-toggle button').last().tap();
  assert.equal(await q('.archive-ledger-row').count(), 4);
  await state.last().tap();
  assert.equal(await q('.archive-ledger-row').count(), 2);
  const url = p.url();
  await p.reload();
  await q('.archive-ledger-row').first().waitFor();
  assert.equal(await q('.archive-ledger-row').count(), 2);
  await q('.archive-ledger-row__title button').first().tap();
  await q('.work-detail').waitFor();
  await p.goBack();
  await q('.archive-ledger-row').first().waitFor();
  assert.equal(p.url(), url);
  await p.setViewportSize({ width: 820, height: 1180 });
  await p.goto(base + '/archive?creator=kim-eunseo');
  await count(4);
  await p.waitForTimeout(600);
  await shot(p, 'creator');
  for (const [slug, host] of Object.entries({
    bingsu: 'snowbowl-bingsu-8dc029',
    'beat-factory': 'beat-factory',
    beatline: 'neon-sekai-rhythm',
    'rift-shift': 'astral-three-1030',
  })) {
    await p.goto(base + '/works/' + slug);
    await q('.btn--detail-primary').waitFor();
    assert.equal(
      await q('.btn--detail-primary').getAttribute('href'),
      'https://' + host + '.gjmannn.chatgpt.site/',
    );
    assert.equal(await q('.detail-related-card').count(), 3);
    for (const tab of await q('.detail-plate-tab').all()) {
      await tab.click();
      await q('.paper-gallery__img').evaluate((img) => img.decode());
    }
    assert.equal(await q('.paper-gallery__img').evaluate((img) => img.naturalWidth), 390);
    await q('.detail-related-card').first().click();
    await p.waitForURL((u) => !u.pathname.endsWith('/' + slug));
  }
  assert.deepEqual(errors, []);
  console.log(
    '8 links, 1 edition, 4 status filters, creator, ordering, ledger, browser history, 14 screenshots and related works passed',
  );
} finally {
  await browser.close();
}
