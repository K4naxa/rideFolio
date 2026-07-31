import { defineRegistry } from "../registry";

const volume = defineRegistry({
  LITER: {
    code: "LITER",
    label: "Liter",
    unit: "L",
    nameKey: "user.volumeUnits.liter",
  },
  GALLON: {
    code: "GALLON",
    label: "Gallon",
    unit: "gal",
    nameKey: "user.volumeUnits.gallon",
  },
});

export const VOLUME_UNITS = volume.entries;
export const volumeUnitCodes = volume.codes;
export type VolumeUnitCode = (typeof volumeUnitCodes)[number];

export function getVolumeUnit(code: string | undefined): string {
  return volume.get(code)?.unit ?? "";
}

export function getVolumeUnitLabel(code: string): string {
  return volume.get(code)?.label ?? "";
}
