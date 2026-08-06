import { defineRegistry } from "../registry";

const consumption = defineRegistry({
  KILOMETERS_PER_LITER: {
    code: "KILOMETERS_PER_LITER",
    odometerType: "distance",
    unit: "Km / L",
    nameKey: "user.consumptionUnits.kmPerL",
    lowerIsBetter: false,
  },
  LITERS_PER_100KM: {
    code: "LITERS_PER_100KM",
    odometerType: "distance",
    unit: "L / 100 km",
    nameKey: "user.consumptionUnits.lPer100km",
    lowerIsBetter: true,
  },
  MILES_PER_LITER: {
    code: "MILES_PER_LITER",
    odometerType: "distance",
    unit: "Miles / L",
    nameKey: "user.consumptionUnits.milesPerL",
    lowerIsBetter: false,
  },
  GALLONS_PER_100_MILES: {
    code: "GALLONS_PER_100_MILES",
    odometerType: "distance",
    unit: "Gallons / 100 Miles",
    nameKey: "user.consumptionUnits.gallonsPer100miles",
    lowerIsBetter: true,
  },
  MILES_PER_GALLON: {
    code: "MILES_PER_GALLON",
    odometerType: "distance",
    unit: "MPG",
    nameKey: "user.consumptionUnits.mpg",
    lowerIsBetter: false,
  },
  KILOMETERS_PER_GALLON: {
    code: "KILOMETERS_PER_GALLON",
    odometerType: "distance",
    unit: "Km / Gallon",
    nameKey: "user.consumptionUnits.kmPerGallon",
    lowerIsBetter: false,
  },
  LITERS_PER_HOUR: {
    code: "LITERS_PER_HOUR",
    odometerType: "hour",
    unit: "L / Hour",
    nameKey: "user.consumptionUnits.lPerHour",
    lowerIsBetter: true,
  },
  HOURS_PER_LITER: {
    code: "HOURS_PER_LITER",
    odometerType: "hour",
    unit: "Hours / L",
    nameKey: "user.consumptionUnits.hoursPerL",
    lowerIsBetter: false,
  },
  GALLONS_PER_HOUR: {
    code: "GALLONS_PER_HOUR",
    odometerType: "hour",
    unit: "Gallons / Hour",
    nameKey: "user.consumptionUnits.gallonsPerHour",
    lowerIsBetter: true,
  },
  HOURS_PER_GALLON: {
    code: "HOURS_PER_GALLON",
    odometerType: "hour",
    unit: "Hours / Gallon",
    nameKey: "user.consumptionUnits.hoursPerGallon",
    lowerIsBetter: false,
  },
});

export const CONSUMPTION_UNITS = consumption.entries;
export type ConsumptionUnitCode = keyof typeof CONSUMPTION_UNITS;
type ConsumptionUnit = (typeof CONSUMPTION_UNITS)[ConsumptionUnitCode];

// The predicate is load-bearing: a plain `.filter` leaves the element type as
// the full union, so the derived code arrays would widen back to all 10 codes.
export const distanceConsumptionUnits = consumption.values.filter(
  (unit): unit is Extract<ConsumptionUnit, { odometerType: "distance" }> =>
    unit.odometerType === "distance",
);
export const distanceConsumptionUnitCodes = distanceConsumptionUnits.map(
  (v) => v.code,
);
export type DistanceConsumptionUnitCode =
  (typeof distanceConsumptionUnitCodes)[number];

export const hourConsumptionUnits = consumption.values.filter(
  (unit): unit is Extract<ConsumptionUnit, { odometerType: "hour" }> =>
    unit.odometerType === "hour",
);
export const hourConsumptionUnitCodes = hourConsumptionUnits.map((v) => v.code);
export type HourConsumptionUnitCode =
  (typeof hourConsumptionUnitCodes)[number];

export function getConsumptionUnitSymbol(code: string): string {
  return consumption.get(code)?.unit ?? "";
}
