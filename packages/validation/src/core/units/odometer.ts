import { defineRegistry } from "../registry";

const odometer = defineRegistry({
  KILOMETER: {
    code: "KILOMETER",
    unit: "km",
    label: "Kilometer",
    nameKey: "vehicle.odometerTypes.kilometer",
  },
  MILE: {
    code: "MILE",
    unit: "mi",
    label: "Mile",
    nameKey: "vehicle.odometerTypes.mile",
  },
  HOUR: {
    code: "HOUR",
    unit: "h",
    label: "Hour",
    nameKey: "vehicle.odometerTypes.hour",
  },
});

export const ODOMETER_TYPES = odometer.entries;
export const odometerTypeCodes = odometer.codes;
export type OdometerTypeCode = (typeof odometerTypeCodes)[number];
export type OdometerUnit = (typeof ODOMETER_TYPES)[OdometerTypeCode]["unit"];

export function getOdometerUnit(code: string | undefined): string {
  return odometer.get(code)?.unit ?? "";
}
