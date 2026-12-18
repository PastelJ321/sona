import { launch } from './browser.mjs';
import assert from 'node:assert/strict';

// Inject a ninth definition only in this browser's copy of the Vite module.
const b = await launch();
try {
  const p = await b.newPage({ reducedMotion: 'reduce' });
  p.setDefaultTimeout(6000);
  const origin = process.env.DEV_BASE || 'http://127.0.0.1:5173';
  await p.route('**/data/projects/registry.ts*', async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(
      /RAW_PROJECT_DEFINITIONS\s*=\s*\[/,
      `RAW_PROJECT_DEFINITIONS = [{
        ...asterismWriteEntry, id:'ninth', slug:'ninth', title:'Ninth',
        shortTitle:'Ninth', englishTitle:'FIFTH', featuredOrder:0, featured:true,
        artwork:undefined, screenshots:[], externalUrl:'https://example.org/'
      },`,
    );
    await route.fulfill({ response, body });
  });
  await p.goto(origin + '/');
  await p.locator('.exhibition-tabs button').first().click();
  await p.locator('.paper-exhibit').filter({ hasText: 'Ninth' }).first().waitFor();
  assert.equal(await p.locator('.paper-exhibit').count(), 4);
  assert.match(await p.locator('.glass-index-trigger').innerText(), /09/);
  await p.goto(origin + '/archive');
  await p.locator('input[type=search]').fill('Ninth');
  await p.locator('.poster-card__media').click();
  await p.waitForURL('**/works/ninth*');
  await p.waitForSelector('.detail-poster-fallback-wrap');
  assert.equal(await p.locator('.btn--detail-primary').getAttribute('href'), 'https://example.org/');
  await p.reload();
  await p.waitForSelector('.detail-poster-fallback-wrap');
  console.log('Ninth project passed home, drawer count, search, detail, link and direct URL');
} finally {
  await b.close();
}
