import { describe, expect, it } from "vitest";
import type { RefillSeriesPoint } from "@repo/validation";
import { consumptionFor, costPerHundredUnits, takeRecent } from "./refill-series";

function point(values: Partial<RefillSeriesPoint>): RefillSeriesPoint {
  return {
    date: new Date("2026-01-01"),
    odometer: 10000,
    validUnits: 500,
    validFuelVolume: 35,
    validPeriodCost: 60,
    ...values,
  };
}

describe("consumptionFor", () => {
  it("weights periods by distance rather than averaging their ratios", () => {
    // 100km on 10L (10 L/100km) and 900km on 45L (5 L/100km).
    // Summing first gives 1000km on 55L = 5.5; averaging the ratios gives 7.5.
    const points = [
      point({ validUnits: 100, validFuelVolume: 10 }),
      point({ validUnits: 900, validFuelVolume: 45 }),
    ];

    expect(consumptionFor(points, "LITERS_PER_100KM").value).toBe(5.5);
  });

  it("returns a null value when there is nothing to divide", () => {
    expect(consumptionFor([], "LITERS_PER_100KM").value).toBeNull();
  });
});

describe("costPerHundredUnits", () => {
  it("narrows to priced periods instead of understating the rate", () => {
    // The unpriced period leaves both sides: 60 / 500km = 12 per 100km.
    const points = [
      point({ validUnits: 500, validPeriodCost: 60 }),
      point({ validUnits: 500, validPeriodCost: null }),
    ];

    expect(costPerHundredUnits(points)).toBe(12);
  });

  it("sums across several priced periods", () => {
    const points = [
      point({ validUnits: 400, validPeriodCost: 50 }),
      point({ validUnits: 600, validPeriodCost: 70 }),
    ];

    expect(costPerHundredUnits(points)).toBe(12);
  });

  it("returns null when no period carries a cost", () => {
    expect(costPerHundredUnits([point({ validPeriodCost: null })])).toBeNull();
  });
});

describe("takeRecent", () => {
  it("keeps the newest points and preserves chronological order", () => {
    const points = [
      point({ date: new Date("2026-01-01") }),
      point({ date: new Date("2026-02-01") }),
      point({ date: new Date("2026-03-01") }),
    ];

    expect(takeRecent(points, 2).map((p) => p.date)).toEqual([
      new Date("2026-02-01"),
      new Date("2026-03-01"),
    ]);
  });

  it("returns everything when the window exceeds the history", () => {
    const points = [point({}), point({})];
    expect(takeRecent(points, 30)).toHaveLength(2);
  });
});
