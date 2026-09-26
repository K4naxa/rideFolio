import type { IconProps } from "@/components/icons/Icon.vue";
import { capitalize } from "@/lib/utils.ts";

const TYPE_ICONS: Record<string, IconProps["name"]> = {
  car: "car",
  motorcycle: "motorcycle",
  boat: "boat",
  other: "otherVehicle",
};

/** Icon for a vehicle type code. A missing or unknown code falls back to the car. */
export function vehicleTypeIcon(code: string | null | undefined): IconProps["name"] {
  return TYPE_ICONS[code?.toLowerCase() ?? ""] ?? "car";
}

/** Vehicle types carry only a code ("car") and an unwired i18n key, so the label is the code itself. */
export function vehicleTypeLabel(code: string): string {
  return capitalize(code);
}
