import { launch, out, shot } from './browser.mjs';
import { writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const b = await launch();
try {
  const p = await b.newPage({ isMobile: true, hasTouch: true, viewport: { width: 1180, height: 820 } });
  const cdp = await p.context().newCDPSession(p);
  // Read chain displacement in the dev browser only. Idle sway is excluded.
  await p.route('**/sculptures/GlassRibbonSculpture.ts*', async (route) => {
    const response = await route.fetch();
    const body =
      (await response.text()) +
      `
const update = GlassRibbonSculpture.prototype.update;
GlassRibbonSculpture.prototype.update = function(...args) {
  update.apply(this,args);
  window.motion = [this.primary, this.echo].map(s => Math.max(...s.height.map(Math.abs)));
  if(window.samples) window.samples.push(window.motion);
};`;
    await route.fulfill({ response, body });
  });
  await p.goto(process.env.DEV_BASE || 'http://127.0.0.1:5173');
  await p.waitForFunction(() => window.motion, undefined, { timeout: 6000 });
  const result = [];
  for (const [width, height, x, y] of [
    [1180, 820, 521, 590],
    [390, 844, 167, 565],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(800);
    await p.evaluate(() => (window.samples = []));
    const send = (type, dx = 0) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x: x + dx, y: y - dx * 0.36 }],
      });
    await send('touchStart');
    for (let j = 1; j <= 10; j++) {
      await send('touchMove', j * width * 0.016);
      await p.waitForTimeout(16);
    }
    await shot(p, 'drag-' + width);
    await send('touchEnd');
    await p.waitForTimeout(2400);
    const drag = await p.evaluate(() => ({
      peak: [0, 1].map((k) => Math.max(...window.samples.map((v) => v[k]))),
      resting: window.motion,
      scroll: scrollY,
    }));
    await p.evaluate(() => (window.samples = []));
    await p.touchscreen.tap(x, y);
    await p.waitForTimeout(400);
    const tap = await p.evaluate(() => Math.max(...window.samples.map((v) => v[0])));
    console.log({ width, drag, tap });
    assert(
      drag.peak[0] > 0.1 &&
        drag.peak[1] > 0.01 &&
        drag.scroll === 0 &&
        drag.resting[0] < 0.03 &&
        tap > 0.1,
    );
    result.push({ width, drag, tap });
  }
  writeFileSync(out + 'motion.json', JSON.stringify(result, null, 2));
} finally {
  await b.close();
}
