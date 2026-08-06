import type {
  Maintenance,
  MaintenancePartDisplay,
  Refill,
  TimelineMaintenanceItem,
  TimelineRefillItem,
  TimelineTodoCompletedItem,
  Todo,
} from "@repo/validation";
import { buildConversionResult } from "../../tests/helpers/utils.ts";
import { buildClientRefill, cuid } from "./refill-factories.ts";
import { buildCompletedTodo } from "./todo-factories.ts";

/**
 * The three shapes the timeline can hold, each already wrapped in its union
 * member so a test hands the row exactly what the list would.
 *
 * Every default is deliberately boring and *complete* — a full tank with a
 * consumption figure, a service with a provider — because the row's per-type
 * branches are mostly about what happens when a field is missing. That is what
 * a test should have to say out loud.
 */

const DEFAULT_DATE = new Date("2026-07-12T15:24:00Z");

export function buildRefillEvent(values?: Partial<Refill>): TimelineRefillItem {
  const data = buildClientRefill({ date: DEFAULT_DATE, ...values });

  // `buildClientRefill` defaults with `??`, which swallows a deliberate null —
  // and "no cost recorded" / "no consumption yet" are precisely the cases the
  // row branches on, so they are put back here.
  if (values && "costTotal" in values) data.costTotal = values.costTotal!;
  if (values && "consumption" in values) data.consumption = values.consumption!;

  return { type: "refill", timestamp: data.date, data };
}

export function buildMaintenanceEvent(values?: Partial<Maintenance>): TimelineMaintenanceItem {
  const data = buildMaintenance(values);
  return { type: "maintenance", timestamp: data.date, data };
}

/** `completedDate` is the one part of `completedData` the row actually prints. */
export function buildTodoEvent(
  values?: Partial<Todo> & { completedDate?: Date },
): TimelineTodoCompletedItem {
  const { completedDate, ...todo } = values ?? {};
  const data = buildCompletedTodo(todo);
  if (completedDate && data.completedData) data.completedData.date = completedDate;

  return { type: "todo", timestamp: data.completedData?.date ?? DEFAULT_DATE, data };
}

export function buildMaintenance(values?: Partial<Maintenance>): Maintenance {
  return {
    id: values?.id ?? cuid(),
    date: values?.date ?? DEFAULT_DATE,
    title: values?.title ?? "Brake fluid flush",
    // `?? ` would swallow a deliberate null, which is the case worth testing.
    serviceProvider:
      values?.serviceProvider !== undefined ? values.serviceProvider : "Halland Motors",
    vehicleId: values?.vehicleId ?? cuid(),
    notes: values?.notes ?? null,
    costTotal: values?.costTotal !== undefined ? values.costTotal : 312.4,
    creator: values?.creator ?? null,
    parts: values?.parts ?? [],
    odometerData:
      values?.odometerData ??
      buildConversionResult({ value: 148_240, unit: "km", type: "DISTANCE" }),
  };
}

/** The row only ever counts parts, so they are built no deeper than that. */
export function buildParts(count: number): MaintenancePartDisplay[] {
  return Array.from(
    { length: count },
    (_, i) => ({ partId: cuid(), name: `Part ${i + 1}` }) as unknown as MaintenancePartDisplay,
  );
}
