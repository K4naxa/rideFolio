/**
 * Deterministic PRNG (mulberry32) so `--seed 123` always produces the exact
 * same fixture data. Reproducible fixtures make UI bugs reproducible too.
 */
export class Rng {
  private state: number;

  constructor(seed: number) {
    this.state = seed >>> 0 || 1;
  }

  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Random float in [min, max). */
  float(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  /** Random integer in [min, max], both inclusive. */
  int(min: number, max: number): number {
    return Math.floor(this.float(min, max + 1));
  }

  bool(probability = 0.5): boolean {
    return this.next() < probability;
  }

  pick<T>(items: readonly T[]): T {
    const item = items[this.int(0, items.length - 1)];
    if (item === undefined) {
      throw new Error("Rng.pick() was called with an empty list.");
    }
    return item;
  }

  /** Up to `count` distinct items, fewer if the pool is smaller. */
  sample<T>(items: readonly T[], count: number): T[] {
    const pool = [...items];
    const picked: T[] = [];
    const size = Math.min(count, pool.length);
    for (let i = 0; i < size; i++) {
      picked.push(...pool.splice(this.int(0, pool.length - 1), 1));
    }
    return picked;
  }
}

export function round(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

/** Moves a date to a plausible logging time of day instead of midnight. */
export function atHour(date: Date, rng: Rng): Date {
  const next = new Date(date);
  next.setHours(rng.int(7, 20), rng.int(0, 59), 0, 0);
  return next;
}
