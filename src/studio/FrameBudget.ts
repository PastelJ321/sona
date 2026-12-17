export const budgets = {
  lite: { pixels: 800000, mirror: 110000, transmission: 0, interval: 3, segments: 144 },
  balanced: { pixels: 1550000, mirror: 260000, transmission: 350000, interval: 2, segments: 220 },
  high: { pixels: 3100000, mirror: 590000, transmission: 870000, interval: 1, segments: 320 },
};
export type Tier = keyof typeof budgets;
const tiers = Object.keys(budgets) as Tier[];
export class FrameBudget {
  tier: Tier;
  private samples: number[] = [];
  private streak = 0;
  private until = 0;
  private observer?: PerformanceObserver;
  private blocked = 0;
  private activeUntil = 0;
  private readonly fixed: boolean;
  private readonly ceiling: number;
  longTasks = 0;
  severe = 0;
  constructor(maxTexture: number, float: boolean) {
    const requested = new URLSearchParams(location.search).get('tier') as Tier;
    this.fixed = tiers.includes(requested);
    this.ceiling = !float || maxTexture < 4096 ? 0 : maxTexture >= 8192 ? 2 : 1;
    this.tier = this.fixed ? requested : tiers[this.ceiling];
    if (window.PerformanceObserver?.supportedEntryTypes.includes('longtask')) {
      this.observer = new PerformanceObserver((list) => {
        this.longTasks += list.getEntries().length;
        for (const task of list.getEntries()) this.blocked += task.duration;
      });
      this.observer.observe({ type: 'longtask' });
    }
  }
  reset(delay = 1800) {
    this.samples.length = this.streak = this.blocked = 0;
    this.until = Math.max(this.until, performance.now() + delay);
  }
  interact() {
    this.activeUntil = performance.now() + 800;
  }
  sample(ms: number, now: number) {
    if (now < this.until) return;
    if (ms > 50) this.severe++;
    this.samples.push(ms);
    if (this.samples.length < 45) return;
    const times = this.samples.sort((a, b) => a - b);
    const median = times[22],
      p95 = times[42];
    const mean = times.reduce((a, t) => a + t, 0) / times.length;
    const variance = times.reduce((a, t) => a + (t - mean) ** 2, 0) / times.length;
    const busy = now < this.activeUntil;
    const slow =
      median > 24 || (times[36] > 25 && (p95 > 34 || variance > 100 || busy || this.blocked > 120));
    const stable = median < 18 && p95 < 22 && variance < 16 && !busy && !this.blocked;
    this.streak = slow ? Math.min(0, this.streak) - 1 : stable ? Math.max(0, this.streak) + 1 : 0;
    this.samples = [];
    this.blocked = 0;
    const i = tiers.indexOf(this.tier);
    const change = this.fixed
      ? 0
      : this.streak <= -3 && i > 0
        ? -1
        : this.streak >= 12 && i < this.ceiling
          ? 1
          : 0;
    const exhausted = !this.fixed && i === 0 && this.streak <= -4 && median > 75;
    if (change) {
      this.tier = tiers[i + change];
      this.reset(change > 0 ? 12000 : 5000);
    }
    return { median, p95, variance, change, exhausted };
  }
  dispose() {
    this.observer?.disconnect();
  }
}
