import { launch, out, shot } from './browser.mjs';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const browser = await launch();
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await p.goto(pathToFileURL(out + 'index.html').href);
  await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
  await p.waitForFunction(() => document.querySelector('video').duration > 0);
  await shot(p, 'neutral', p.locator('#neutral'));
  for (const width of [1280, 390, 320]) {
    await p.setViewportSize({ width, height: 800 });
    assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  }
  console.log(
    await p.evaluate(() => [document.images.length, document.querySelector('video').duration]),
  );
} finally {
  await browser.close();
}
