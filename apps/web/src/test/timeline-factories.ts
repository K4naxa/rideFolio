import type {
  TimelineMaintenanceItem,
  TimelineRefillItem,
  TimelineTodoItem,
} from "@repo/validation";
import { buildConversionResult } from "../../tests/helpers/utils.ts";
import { cuid } from "./refill-factories.ts";

/**
 * The three shapes the timeline can hold.
 *
 * A timeline item is a projection of an event rather than the event itself, so
 * these build the projection directly — they do not go through the `Refill` /
 * `Maintenance` / `Todo` factories, which exist for the detail views and carry
 * a great deal the row cannot see.
 *
 * Every default is deliberately boring and *complete* — a tank with a
 * consumption figure, a service with a provider — because the row's per-type
 * branches are mostly about what happens when a field is missing. That is what
 * a test should have to say out loud. Overrides are spread last so passing a
 * deliberate `null` reads as one, which is exactly the case worth testing.
 */

const DEFAULT_DATE = new Date("2026-07-12T15:24:00Z");

export function buildRefillEvent(values?: Partial<TimelineRefillItem>): TimelineRefillItem {
  return {
    type: "refill",
    id: cuid(),
    vehicleId: cuid(),
    timestamp: DEFAULT_DATE,
    cost: 84.18,
    notes: "",
    fuelVolume: buildConversionResult({ value: 45.5 }),
    odometer: buildConversionResult({ value: 12_345, unit: "km", type: "DISTANCE" }),
    consumption: buildConversionResult({ value: 6.4, unit: "l/100km" }),
    ...values,
  };
}

export function buildMaintenanceEvent(
  values?: Partial<TimelineMaintenanceItem>,
): TimelineMaintenanceItem {
  return {
    type: "maintenance",
    id: cuid(),
    vehicleId: cuid(),
    timestamp: DEFAULT_DATE,
    cost: 312.4,
    title: "Brake fluid flush",
    serviceProvider: "Halland Motors",
    notes: null,
    partCount: 0,
    odometer: buildConversionResult({ value: 148_240, unit: "km", type: "DISTANCE" }),
    ...values,
  };
}

export function buildTodoEvent(values?: Partial<TimelineTodoItem>): TimelineTodoItem {
  return {
    type: "todo",
    id: cuid(),
    vehicleId: cuid(),
    // For a todo the timestamp is the completion — nothing else puts it here.
    timestamp: DEFAULT_DATE,
    cost: null,
    title: "Replace cabin filter",
    description: "",
    ...values,
  };
}
