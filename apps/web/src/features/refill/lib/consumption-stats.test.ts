import { describe, expect, it } from "vitest";
import type { RefillSeriesPoint } from "@repo/validation";
import {
  MIN_SAMPLE_FOR_BAND,
  buildRangeStrip,
  consumptionValues,
  formatStripValue,
  quantile,
  summarize,
} from "./consumption-stats";

/** Ten values with a clean, known quartile spread. */
const CLEAN = [5.8, 6.0, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.8, 7.0];

describe("quantile", () => {
  it("interpolates linearly on (n-1)p, matching R/NumPy type 7", () => {
    // (5-1)*0.25 = 1 exactly, so no interpolation is needed.
    expect(quantile([1, 2, 3, 4, 5], 0.25)).toBe(2);
    // (4-1)*0.25 = 0.75 lands three quarters of the way from 1 to 2.
    expect(quantile([1, 2, 3, 4], 0.25)).toBeCloseTo(1.75, 10);
    expect(quantile([1, 2, 3, 4], 0.75)).toBeCloseTo(3.25, 10);
  });

  it("returns the bounds at p=0 and p=1", () => {
    expect(quantile([1, 2, 3, 4], 0)).toBe(1);
    expect(quantile([1, 2, 3, 4], 1)).toBe(4);
  });

  it("handles degenerate samples", () => {
    expect(quantile([], 0.5)).toBeNaN();
    expect(quantile([7], 0.25)).toBe(7);
  });
});

describe("summarize", () => {
  it("derives Tukey fences from the quartiles", () => {
    const summary = summarize([1, 2, 3, 4, 5])!;

    expect(summary.q1).toBe(2);
    expect(summary.median).toBe(3);
    expect(summary.q3).toBe(4);
    expect(summary.iqr).toBe(2);
    expect(summary.fenceLo).toBe(2 - 1.5 * 2);
    expect(summary.fenceHi).toBe(4 + 1.5 * 2);
  });

  it("does not care what order the values arrive in", () => {
    const shuffled = summarize([5, 1, 4, 2, 3])!;
    const sorted = summarize([1, 2, 3, 4, 5])!;

    expect(shuffled).toEqual(sorted);
  });

  it("is null for an empty sample", () => {
    expect(summarize([])).toBeNull();
  });
});

describe("buildRangeStrip", () => {
  it(`is null below ${MIN_SAMPLE_FOR_BAND} refills, and builds at exactly that many`, () => {
    const seven = CLEAN.slice(0, MIN_SAMPLE_FOR_BAND - 1);
    const eight = CLEAN.slice(0, MIN_SAMPLE_FOR_BAND);

    expect(buildRangeStrip(seven, 6.4)).toBeNull();
    expect(buildRangeStrip(eight, 6.4)).not.toBeNull();
  });

  it("keeps the whole range when the history has no outliers", () => {
    const model = buildRangeStrip(CLEAN, 6.4)!;
    const [lo, hi] = model.domain;

    // Only the 4% padding sits outside the data, nothing was cut.
    expect(lo).toBeLessThan(5.8);
    expect(hi).toBeGreaterThan(7.0);
    expect(lo).toBeCloseTo(5.8 - (7.0 - 5.8) * 0.04, 10);
    expect(hi).toBeCloseTo(7.0 + (7.0 - 5.8) * 0.04, 10);
  });

  it("clips the axis to the Tukey fence when one entry is wild", () => {
    // A mistyped odometer produces an absurd figure. It must not drag the axis.
    const withTypo = [...CLEAN, 42];
    const model = buildRangeStrip(withTypo, 6.4)!;

    expect(model.domain[1]).toBeLessThan(10);
    // ...and it is excluded from the plotted distribution.
    expect(model.dots.length).toBeLessThanOrEqual(CLEAN.length);
    expect(model.sampleCount).toBe(withTypo.length);
  });

  it("stretches the domain to keep an outlying current refill on the track", () => {
    const model = buildRangeStrip(CLEAN, 12)!;

    expect(model.isOutlier).toBe(true);
    expect(model.current.pct).toBeGreaterThanOrEqual(0);
    expect(model.current.pct).toBeLessThanOrEqual(100);
    expect(model.domain[1]).toBeGreaterThanOrEqual(12);
  });

  it("does not flag a refill sitting inside the fences", () => {
    expect(buildRangeStrip(CLEAN, 6.4)!.isOutlier).toBe(false);
  });

  it("places the band, median and marker on a shared 0-100 scale", () => {
    const model = buildRangeStrip(CLEAN, 6.4)!;
    const [lo, hi] = model.domain;
    const expected = (value: number) => ((value - lo) / (hi - lo)) * 100;

    expect(model.band.fromPct).toBeCloseTo(expected(model.band.from), 10);
    expect(model.band.toPct).toBeCloseTo(expected(model.band.to), 10);
    expect(model.median.pct).toBeCloseTo(expected(model.median.value), 10);
    expect(model.current.pct).toBeCloseTo(expected(6.4), 10);
    expect(model.band.fromPct).toBeLessThan(model.median.pct);
    expect(model.median.pct).toBeLessThan(model.band.toPct);
  });

  it("labels the domain bounds and both band edges", () => {
    const model = buildRangeStrip(CLEAN, 6.4)!;

    expect(model.ticks.map((tick) => tick.value)).toEqual([
      model.domain[0],
      model.band.from,
      model.band.to,
      model.domain[1],
    ]);
    expect(model.ticks[0].pct).toBeCloseTo(0, 10);
    expect(model.ticks[3].pct).toBeCloseTo(100, 10);
  });

  it("centres a single dot and grows a stack symmetrically around it", () => {
    // One bin holds three refills, another holds one.
    const model = buildRangeStrip([...CLEAN, 6.4, 6.4], 6.4, { binCount: 4 })!;
    const lanesByPct = new Map<number, number[]>();
    for (const dot of model.dots) {
      lanesByPct.set(dot.pct, [...(lanesByPct.get(dot.pct) ?? []), dot.lane]);
    }

    for (const lanes of lanesByPct.values()) {
      const sum = lanes.reduce((total, lane) => total + lane, 0);
      expect(sum).toBeCloseTo(0, 10);
    }
  });

  it("caps how many dots one bin may stack", () => {
    const crowded = Array.from({ length: 40 }, () => 6.3);
    const model = buildRangeStrip([...crowded, 5.9, 6.9], 6.3, { maxDotsPerBin: 3 })!;
    const perBin = new Map<number, number>();
    for (const dot of model.dots) perBin.set(dot.pct, (perBin.get(dot.pct) ?? 0) + 1);

    expect(Math.max(...perBin.values())).toBe(3);
  });

  it("survives a history where every refill came out identical", () => {
    const model = buildRangeStrip(
      Array.from({ length: 10 }, () => 6.3),
      6.3,
    )!;

    expect(model.domain[0]).toBeLessThan(model.domain[1]);
    expect(model.current.pct).toBeCloseTo(50, 10);
    expect(Number.isFinite(model.median.pct)).toBe(true);
  });
});

describe("formatStripValue", () => {
  it("uses one decimal at an ordinary spread", () => {
    const model = buildRangeStrip(CLEAN, 6.4)!;

    expect(formatStripValue(model, model.current.value)).toBe("6.4");
  });

  it("adds a decimal when the whole domain spans less than a unit", () => {
    // Every figure would render as "6.3" at one decimal.
    const tight = Array.from({ length: 10 }, (_, i) => 6.3 + i * 0.01);
    const model = buildRangeStrip(tight, 6.34)!;

    expect(formatStripValue(model, model.current.value)).toBe("6.34");
  });
});

describe("consumptionValues", () => {
  function point(values: Partial<RefillSeriesPoint>): RefillSeriesPoint {
    return {
      date: new Date("2026-01-01"),
      odometer: 10_000,
      validUnits: 500,
      validFuelVolume: 35,
      validPeriodCost: 60,
      ...values,
    };
  }

  it("drops periods that anchor no consumption", () => {
    const values = consumptionValues(
      [
        point({ validUnits: 1000, validFuelVolume: 60 }),
        point({ validUnits: null, validFuelVolume: 60 }),
        point({ validUnits: 1000, validFuelVolume: null }),
      ],
      "LITERS_PER_100KM",
    );

    expect(values).toEqual([6]);
  });
});
