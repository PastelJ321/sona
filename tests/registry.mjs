import { launch } from './browser.mjs';
import assert from 'node:assert/strict';

// Inject extra definitions only in this browser's copy of the Vite module.
const b = await launch();
try {
  const p = await b.newPage({ reducedMotion: 'reduce' });
  p.setDefaultTimeout(6000);
  const origin = process.env.DEV_BASE || 'http://127.0.0.1:5173';
  let total = 9;
  await p.route('**/data/projects/registry.ts*', async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(
      /RAW_PROJECT_DEFINITIONS\s*=\s*\[/,
      `RAW_PROJECT_DEFINITIONS = [...Array.from({ length: ${total - 8} }, (_, i) => ({
        ...asterismWriteEntry, id:'extra'+i, slug:'extra'+i, title:'Extra'+i,
        shortTitle:'Extra'+i, englishTitle:'EXTRA'+i, featuredOrder:9+i, featured:true,
        artwork:undefined, screenshots:[], externalUrl:'https://example.org/'
      })),`,
    );
    await route.fulfill({ response, body });
  });
  const tabs = p.locator('.exhibition-tabs button');
  const indexes = p.locator('.paper-exhibit__index');
  for (total of [9, 10, 11]) {
    await p.goto(origin + '/');
    await indexes.first().waitFor();
    assert.equal(await tabs.count(), total > 10 ? 2 : 0);
    assert.deepEqual(await indexes.allTextContents(),
      Array.from({ length: Math.min(total, 10) }, (_, i) => String(i + 1).padStart(2, '0')));
    assert.match(await p.locator('.glass-index-trigger').innerText(), new RegExp(String(total)));
  }
  assert.deepEqual(await tabs.allTextContents(), ['01 — 10', '11']);
  await tabs.last().click();
  assert.deepEqual(await indexes.allTextContents(), ['11']);
  await tabs.first().click();
  assert.equal(await indexes.count(), 10);
  await p.goto(origin + '/archive');
  await p.locator('input[type=search]').fill('Extra0');
  await p.locator('.poster-card__media').click();
  await p.waitForURL('**/works/extra0*');
  await p.waitForSelector('.detail-poster-fallback-wrap');
  assert.equal(await p.locator('.btn--detail-primary').getAttribute('href'), 'https://example.org/');
  await p.reload();
  await p.waitForSelector('.detail-poster-fallback-wrap');
  console.log('9, 10 and 11 projects passed home, drawer count, search, detail, link and direct URL');
} finally {
  await b.close();
}
