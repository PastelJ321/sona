import assert from 'node:assert/strict';
import { FrameBudget } from '../src/studio/FrameBudget.ts';
globalThis.location = { search: '' };
globalThis.window = {};
const budget = new FrameBudget(8192, true);
function frames(duration, count, b = budget) {
  let result;
  for (let i = 0; i < count; i++) result = b.sample(duration, performance.now() + 30000);
  return result;
}
frames(100, 1);
frames(16, 44);
assert.equal(budget.tier, 'high');
frames(35, 135);
assert.equal(budget.tier, 'balanced');
assert.equal(budget.sample(150, performance.now()), undefined);
frames(17, 540);
assert.equal(budget.tier, 'high');
const lite = new FrameBudget(8192, false);
frames(16, 540, lite);
assert.equal(lite.tier, 'lite');
assert(frames(95, 180, lite).exhausted);
console.log(
  'single drop, sustained drop, cooldown, recovery, capability ceiling and static fallback passed',
);
