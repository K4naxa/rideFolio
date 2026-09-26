/**
 * Robust summary statistics over a vehicle's consumption history, plus the view
 * model the range strip draws from them.
 *
 * Pure and Vue-free, like its sibling `refill-series.ts`: the shaping is the
 * part worth unit-testing, and the vehicle overview will want the same numbers
 * the refill detail modal shows.
 *
 * WHY QUARTILES AND NOT MEAN ± SD
 * Consumption is right-skewed — towing, winter and city stints all push one
 * way. A standard deviation is not robust: one bad tank inflates it enough to
 * swallow the very anomaly it should be flagging. Quartiles are distribution-
 * free, robust by construction, and say something a driver can act on: half
 * your refills land in this band.
 */
import type { ConsumptionUnitCode, RefillSeriesPoint } from "@repo/validation";
import { calculateConsumption } from "@repo/validation";

/**
 * Fewest refills that can support a band.
 *
 * Below this, quartiles are noise dressed up as a statistic — `buildRangeStrip`
 * returns null and the caller falls back to showing the figure on its own.
 */
export const MIN_SAMPLE_FOR_BAND = 8;

/** Tukey's constant. 1.5·IQR beyond the quartiles is "outlier", 3·IQR is "extreme". */
const TUKEY_K = 1.5;

/** Breathing room at each end so a marker at an extreme is not half-clipped. */
const PAD_RATIO = 0.04;

const DEFAULT_BIN_COUNT = 28;

/**
 * Dots stacked on one bin before the rest are dropped. Three keeps a busy
 * vehicle's strip legible; the shape is the point, not the exact census.
 */
const DEFAULT_MAX_DOTS_PER_BIN = 3;

/**
 * The p-quantile of an already-sorted ascending array.
 *
 * Hyndman-Fan **type 7** — linear interpolation on `(n-1)p`. This is the
 * default in R, NumPy and Excel's PERCENTILE.INC, so pinning it here means a
 * future server-side implementation lands on the same numbers rather than one
 * of the other eight defensible definitions.
 */
export function quantile(sorted: number[], p: number): number {
  if (sorted.length === 0) return NaN;
  if (sorted.length === 1) return sorted[0];

  const h = (sorted.length - 1) * p;
  const lo = Math.floor(h);
  const hi = Math.ceil(h);
  if (lo === hi) return sorted[lo];

  return sorted[lo] + (h - lo) * (sorted[hi] - sorted[lo]);
}

export type ConsumptionSummary = {
  n: number;
  min: number;
  max: number;
  q1: number;
  median: number;
  q3: number;
  iqr: number;
  /** Tukey fences. Values outside these are outliers and get cut from the plot. */
  fenceLo: number;
  fenceHi: number;
};

/** Quartile summary of a sample. Null when there is nothing to summarize. */
export function summarize(values: number[]): ConsumptionSummary | null {
  if (values.length === 0) return null;

  const sorted = [...values].sort((a, b) => a - b);
  const q1 = quantile(sorted, 0.25);
  const median = quantile(sorted, 0.5);
  const q3 = quantile(sorted, 0.75);
  const iqr = q3 - q1;

  return {
    n: sorted.length,
    min: sorted[0],
    max: sorted[sorted.length - 1],
    q1,
    median,
    q3,
    iqr,
    fenceLo: q1 - TUKEY_K * iqr,
    fenceHi: q3 + TUKEY_K * iqr,
  };
}

/** One plotted refill. `lane` is a signed offset from the dot row's centre line. */
export type StripDot = { pct: number; lane: number };

export type RangeStripModel = {
  /** Track bounds in value space, after fencing, current-inclusion and padding. */
  domain: [number, number];
  /** The interquartile band — where half of this vehicle's refills land. */
  band: { from: number; to: number; fromPct: number; toPct: number };
  median: { value: number; pct: number };
  /** The refill being viewed. Always inside the domain, by construction. */
  current: { value: number; pct: number };
  /** Axis labels: domain floor, both band edges, domain ceiling. */
  ticks: { value: number; pct: number }[];
  /** Binned distribution of every non-outlier refill. */
  dots: StripDot[];
  /** How many refills the statistics are drawn from, outliers included. */
  sampleCount: number;
  /** True when this refill falls outside the Tukey fences. */
  isOutlier: boolean;
};

function padDomain(lo: number, hi: number): [number, number] {
  const span = hi - lo;

  // Every refill came out identical, so there is no span to pad a fraction of.
  // Invent a symmetric window rather than dividing by zero downstream.
  if (span <= 0) {
    const fallback = Math.abs(lo) * 0.05 || 1;
    return [lo - fallback, hi + fallback];
  }

  const pad = span * PAD_RATIO;
  return [lo - pad, hi + pad];
}

function clamp(value: number, lo: number, hi: number) {
  return Math.min(Math.max(value, lo), hi);
}

/**
 * Bins the sample and stacks each bin into centred lanes.
 *
 * Lanes are signed offsets so a lone dot sits on the centre line and a stack
 * grows symmetrically around it — a centred dot plot rather than a column
 * anchored to one edge.
 */
function buildDots(
  values: number[],
  domain: [number, number],
  binCount: number,
  maxPerBin: number,
): StripDot[] {
  const [lo, hi] = domain;
  const span = hi - lo;
  if (span <= 0) return [];

  const counts = new Map<number, number>();
  for (const value of values) {
    const index = clamp(Math.floor(((value - lo) / span) * binCount), 0, binCount - 1);
    counts.set(index, (counts.get(index) ?? 0) + 1);
  }

  const dots: StripDot[] = [];
  // Sorted so the output is stable regardless of the input's order.
  for (const index of [...counts.keys()].sort((a, b) => a - b)) {
    const stack = Math.min(counts.get(index)!, maxPerBin);
    const pct = ((index + 0.5) / binCount) * 100;
    for (let lane = 0; lane < stack; lane++) {
      dots.push({ pct, lane: lane - (stack - 1) / 2 });
    }
  }

  return dots;
}

/**
 * Builds the range strip for one refill against its vehicle's history.
 *
 * The domain is the data's own range clipped to the Tukey fences, so a clean
 * history loses nothing and a mistyped odometer entry stops dragging the axis
 * out. `current` is then folded in unconditionally — the refill you are looking
 * at is never the one that gets hidden, even when it is the outlier.
 *
 * Null below `MIN_SAMPLE_FOR_BAND`.
 */
export function buildRangeStrip(
  values: number[],
  current: number,
  options: { binCount?: number; maxDotsPerBin?: number } = {},
): RangeStripModel | null {
  const summary = summarize(values);
  if (!summary || summary.n < MIN_SAMPLE_FOR_BAND) return null;

  const inliers = values.filter((value) => value >= summary.fenceLo && value <= summary.fenceHi);

  const domain = padDomain(
    Math.min(Math.max(summary.min, summary.fenceLo), current),
    Math.max(Math.min(summary.max, summary.fenceHi), current),
  );

  const [lo, hi] = domain;
  const scale = (value: number) => ((value - lo) / (hi - lo)) * 100;

  return {
    domain,
    band: {
      from: summary.q1,
      to: summary.q3,
      fromPct: scale(summary.q1),
      toPct: scale(summary.q3),
    },
    median: { value: summary.median, pct: scale(summary.median) },
    current: { value: current, pct: scale(current) },
    ticks: [lo, summary.q1, summary.q3, hi].map((value) => ({ value, pct: scale(value) })),
    dots: buildDots(
      inliers,
      domain,
      options.binCount ?? DEFAULT_BIN_COUNT,
      options.maxDotsPerBin ?? DEFAULT_MAX_DOTS_PER_BIN,
    ),
    sampleCount: summary.n,
    isOutlier: current < summary.fenceLo || current > summary.fenceHi,
  };
}

/**
 * Decimals a figure needs to stay distinct at this domain's scale.
 *
 * Data-driven rather than a fixed constant: a vehicle whose whole range spans
 * 0.4 L/100km would render every figure as the same number at one decimal.
 * Shared so the strip and the card's breakdown cannot disagree about precision.
 */
export function stripDecimals(model: RangeStripModel): number {
  const [lo, hi] = model.domain;
  return hi - lo < 1 ? 2 : 1;
}

/** One of the model's figures, formatted for display. */
export function formatStripValue(model: RangeStripModel, value: number): string {
  return value.toFixed(stripDecimals(model));
}

/**
 * Every period in the series that yields a real consumption figure, in the
 * viewer's unit.
 *
 * Partial and skipped refills anchor no period, so `calculateConsumption`
 * returns a null value for them and they drop out here rather than entering the
 * distribution as zeroes.
 */
export function consumptionValues(
  points: RefillSeriesPoint[],
  unitCode: ConsumptionUnitCode,
): number[] {
  return points
    .map((point) => calculateConsumption(point, unitCode).value)
    .filter((value): value is number => value != null);
}
