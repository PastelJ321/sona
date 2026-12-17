import { launch, base, shot } from './browser.mjs';
const browser = await launch();
try {
  const p = await browser.newPage();
  p.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text().slice(-1100));
  });
  p.on('pageerror', console.error);
  for (const spec of process.argv.slice(2)) {
    const [name, width, height, path = '/', selector] = spec.split(',');
    await p.setViewportSize({ width: +width, height: +height });
    await p.goto(base + path, { waitUntil: 'domcontentloaded' });
    await p.waitForTimeout(1600);
    if (selector)
      await p
        .locator(selector)
        .first()
        .evaluate((x) => x.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await p.waitForTimeout(600);
    console.log(
      name,
      await p.evaluate(() => [
        document.body.scrollWidth,
        window.__SONA_STUDIO_STATS__,
        performance.getEntriesByType('resource').reduce((a, b) => a + b.decodedBodySize, 0),
      ]),
    );
    await shot(p, name);
  }
} finally {
  await browser.close();
}
