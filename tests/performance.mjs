import { launch, base, out, shot } from './browser.mjs';
import fs from 'node:fs';
const b = await launch();
try {
  const p = await b.newPage({
    viewport: { width: 1180, height: 820 },
    deviceScaleFactor: 2,
    hasTouch: true,
  });
  await p.goto(base + '/?perf=1');
  await p.waitForFunction(() => window.__SONA_STUDIO_STATS__);
  const metrics = await p.evaluate(async () => {
    const start = performance.now(),
      delta = [],
      states = [],
      tasks = [],
      delays = [];
    const po = new PerformanceObserver((list) =>
      tasks.push(...list.getEntries().map((t) => t.duration)),
    );
    po.observe({ type: 'longtask' });
    const canvas = document.querySelector('canvas');
    const el = canvas.parentElement.parentElement;
    let prev = start,
      active = false;
    return await new Promise((resolve) => {
      function frame(now) {
        if (now > prev) delta.push(now - prev);
        prev = now;
        const t = (now - start) / 1000;
        if (states.length <= t) states.push(window.__SONA_STUDIO_STATS__);
        const pos = t % 4;
        const type =
          pos < 1.4 ? (active ? 'pointermove' : 'pointerdown') : active ? 'pointerup' : 'pointermove';
        active = pos < 1.4;
        const x = innerWidth * (0.45 + 0.11 * Math.sin(pos * 4)),
          y = innerHeight * (0.68 + 0.07 * Math.sin(pos * 3));
        el.dispatchEvent(
          new PointerEvent(type, {
            isPrimary: true,
            pointerType: 'mouse',
            pointerId: 1,
            clientX: x,
            clientY: y,
            buttons: active ? 1 : 0,
            bubbles: true,
          }),
        );
        if (type === 'pointerdown') requestAnimationFrame((n) => delays.push(n - now));
        window.scrollTo({ top: Math.round(110 * (1 - Math.cos(t * 1.47))), behavior: 'instant' });
        if (t < 61) {
          requestAnimationFrame(frame);
          return;
        }
        delta.sort((a, b) => a - b);
        const at = (q) => delta[Math.floor(q * delta.length)];
        po.disconnect();
        resolve({
          duration: t,
          frames: delta.length,
          medianFPS: 1000 / at(0.5),
          p95: at(0.95),
          severe: delta.filter((f) => f > 50).length,
          longTasks: tasks,
          inputToNextRAF: delays,
          states,
        });
      }
      requestAnimationFrame(frame);
    });
  });
  console.log({ ...metrics, states: metrics.states.at(-1) });
  fs.writeFileSync(
    out + 'performance.json',
    JSON.stringify({ browser: b.version(), ...metrics }, null, 2),
  );
  await shot(p, 'telemetry');
} finally {
  await b.close();
}
