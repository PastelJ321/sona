import { launch, base } from './browser.mjs';
import { writeFileSync } from 'node:fs';
const b = await launch();
try {
  const p = await b.newPage();
  p.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text());
  });
  for (const [name, width, height] of [
    ['phone', 780, 1688],
    ['tablet', 1000, 1340],
    ['wide', 1920, 874],
    ['scene', 1680, 1050],
  ]) {
    await p.setViewportSize({ width, height });
    await p.goto(base + '/?tier=high');
    await p.waitForSelector('canvas.ready');
    await p.addStyleTag({
      content: '.site-header,.hero-current__overlay,.act-bridge{visibility:hidden}',
    });
    await p.waitForTimeout(1100);
    const buffer = await p.screenshot();
    const data = await p.evaluate(async (src) => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + src;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      c.getContext('2d').drawImage(img, 0, 0);
      return c.toDataURL('image/webp', 0.9).split(',')[1];
    }, buffer.toString('base64'));
    writeFileSync('public/assets/print/' + name + '.webp', Buffer.from(data, 'base64'));
  }
} finally {
  await b.close();
}
