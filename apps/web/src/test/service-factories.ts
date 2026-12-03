import type { ServiceItemView, ServicePartCatalog, ServicePartSuggestion, ServiceRecordView } from "@repo/validation";
import { normalizePartName } from "@repo/validation";
import { cuid } from "./refill-factories.ts";
import { buildConversionResult } from "../../tests/helpers/utils.ts";

export function buildServiceItem(values?: Partial<ServiceItemView>): ServiceItemView {
  return {
    id: values?.id ?? cuid(),
    rawPartName: values?.rawPartName ?? "Oil filter",
    canonicalPartId: values?.canonicalPartId ?? null,
    productName: values?.productName ?? null,
    notes: values?.notes ?? null,
    cost: values?.cost ?? null,
    positions: values?.positions ?? [],
    attachments: values?.attachments ?? [],
  };
}

export function buildServiceRecord(values?: Partial<ServiceRecordView>): ServiceRecordView {
  return {
    id: values?.id ?? cuid(),
    date: values?.date ?? new Date("2026-01-15T10:00:00Z"),
    createdAt: values?.createdAt ?? new Date("2026-01-15T10:05:00Z"),
    title: values?.title ?? "Oil change",
    serviceProvider: values?.serviceProvider ?? "Joe's Garage",
    vehicleId: values?.vehicleId ?? cuid(),
    notes: values?.notes ?? "",
    costTotal: values?.costTotal ?? 84.18,
    creator: values?.creator ?? { id: cuid(), name: "Test User", image: null },
    items: values?.items ?? [buildServiceItem()],
    odometerData: values?.odometerData ?? buildConversionResult({ value: 12_345, unit: "km", type: "DISTANCE" }),
  };
}

export function buildServicePartSuggestion(values?: Partial<ServicePartSuggestion>): ServicePartSuggestion {
  const name = values?.name ?? "Oil filter";
  return {
    canonicalPartId: values?.canonicalPartId ?? cuid(),
    name,
    normalizedName: values?.normalizedName ?? normalizePartName(name),
    positional: values?.positional ?? false,
    vehicleTypes: values?.vehicleTypes ?? ["CAR"],
    lastUsed: values?.lastUsed ?? null,
  };
}

export function buildServicePartCatalog(values?: Partial<ServicePartCatalog>): ServicePartCatalog {
  return {
    parts: values?.parts ?? [buildServicePartSuggestion()],
    positionsByVehicleType: values?.positionsByVehicleType ?? { CAR: ["FRONT", "REAR"] },
  };
}
