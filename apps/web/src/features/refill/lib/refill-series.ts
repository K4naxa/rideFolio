import {
  aggregateConsumption,
  calculateConsumption,
  type ConsumptionUnitCode,
  type Measurement,
  type RefillSeriesPoint,
} from "@repo/validation";

/**
 * Derivations over a vehicle's refill series.
 *
 * Pure and Vue-free on purpose: the series arrives as one lifetime payload and
 * every view slices it differently, so the shaping lives here rather than in
 * the query or in each component.
 */

/** A series point formatted for display, ready to plot. */
export type ConsumptionPoint = {
  date: Date;
  consumption: Measurement;
};

/** The most recent `count` points, oldest first. */
export function takeRecent(points: RefillSeriesPoint[], count: number): RefillSeriesPoint[] {
  return count >= points.length ? points : points.slice(-count);
}

export function filterByRange(
  points: RefillSeriesPoint[],
  from: Date,
  to: Date = new Date(),
): RefillSeriesPoint[] {
  return points.filter((point) => {
    const date = new Date(point.date);
    return date >= from && date <= to;
  });
}

/** Formats each point individually for plotting as a per-refill series. */
export function toConsumptionPoints(
  points: RefillSeriesPoint[],
  unitCode: ConsumptionUnitCode,
): ConsumptionPoint[] {
  return points.map((point) => ({
    date: new Date(point.date),
    consumption: calculateConsumption(point, unitCode),
  }));
}

/**
 * Distance-weighted consumption across the given points.
 *
 * Delegates to the shared aggregate so a bucket here and the lifetime figure on
 * the vehicle details card are computed the same way.
 */
export function consumptionFor(
  points: RefillSeriesPoint[],
  unitCode: ConsumptionUnitCode,
): Measurement {
  return aggregateConsumption(points, unitCode);
}

/**
 * Cost per 100 units over the given points.
 *
 * Complete-case: periods without a logged cost drop out of both the numerator
 * and the denominator, so one unpriced refill narrows the sample rather than
 * understating the rate. Null when no period in the bucket carries a cost.
 */
export function costPerHundredUnits(points: RefillSeriesPoint[]): number | null {
  const priced = points.filter(
    (point) => point.validPeriodCost !== null && point.validUnits !== null,
  );
  if (priced.length === 0) return null;

  const cost = priced.reduce((sum, point) => sum + point.validPeriodCost!, 0);
  const units = priced.reduce((sum, point) => sum + point.validUnits!, 0);
  if (units <= 0) return null;

  return Number(((cost / units) * 100).toFixed(2));
}
