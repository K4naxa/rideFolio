import { TimelineEventTypes, type TimelineEventType, type TimelineItem } from "@repo/validation";
import { endOfDay, startOfDay } from "date-fns";
import type { TimelineFilters } from "./useTimelineFilters";

/**
 * The filtering the server used to do, moved onto the one list the client
 * already holds.
 *
 * Every function here is pure and takes the items it works on, so the whole
 * ruleset is readable in one place and testable without a query, a component or
 * a clock. `useTimelineFilters` is the only thing that wraps them in computeds.
 */

/**
 * Counts for the filter rail, each dimension blind to its own selection.
 *
 * That blindness is the whole point of a facet: the number beside "Refill" has
 * to say how many entries you would get *if you ticked it*, so it cannot itself
 * be filtered by the types you have already ticked — otherwise every unticked
 * option would read 0 the moment you tick one. The dimensions that are not
 * being counted (dates, search) always apply.
 *
 * `total` is therefore the "All" count rather than the size of the library: it
 * is what the type dimension collapses to when nothing in it is selected.
 */
export type TimelineFacets = {
  total: number;
  byType: Record<TimelineEventType, number>;
  byVehicle: Record<string, number>;
};

/**
 * Timestamps arrive as JSON strings even though the type says `Date` — nothing
 * revives them on the way in — so every comparison goes through `new Date`.
 */
const instantOf = (item: TimelineItem) => new Date(item.timestamp).getTime();

/** An empty selection is the canonical "everything", on both dimensions. */
export function matchesVehicle(item: TimelineItem, filters: TimelineFilters): boolean {
  const ids = filters.vehicleIds ?? [];
  return ids.length === 0 || ids.includes(item.vehicleId);
}

export function matchesEventType(item: TimelineItem, filters: TimelineFilters): boolean {
  const types = filters.eventTypes ?? [];
  return types.length === 0 || types.includes(item.type);
}

/**
 * Both bounds are whole days: the panel picks a date, not an instant, so "to
 * 25 July" has to keep everything logged on the 25th rather than only what
 * happened at midnight.
 */
export function matchesDateRange(item: TimelineItem, filters: TimelineFilters): boolean {
  const { startDate, endDate } = filters;
  if (!startDate && !endDate) return true;

  const at = instantOf(item);
  if (startDate && at < startOfDay(new Date(startDate)).getTime()) return false;
  if (endDate && at > endOfDay(new Date(endDate)).getTime()) return false;
  return true;
}

/**
 * The prose each type carries — the same fields the server used to search.
 *
 * Refill notes and a todo's description are on the item for this and nothing
 * else: no row prints them. They are the one part of the payload that is paid
 * for by search rather than by the ledger.
 */
function searchableText(item: TimelineItem): (string | null | undefined)[] {
  switch (item.type) {
    case "refill":
      return [item.notes];
    case "maintenance":
      return [item.title, item.serviceProvider, item.notes];
    case "todo":
      return [item.title, item.description];
  }
}

export function matchesSearch(item: TimelineItem, filters: TimelineFilters): boolean {
  const needle = filters.search?.trim().toLowerCase();
  if (!needle) return true;
  return searchableText(item).some((text) => text?.toLowerCase().includes(needle));
}

/** Every dimension at once — what the ledger actually renders. */
export function matchesTimelineFilters(item: TimelineItem, filters: TimelineFilters): boolean {
  return (
    matchesVehicle(item, filters) &&
    matchesEventType(item, filters) &&
    matchesDateRange(item, filters) &&
    matchesSearch(item, filters)
  );
}

/** Order is the server's — newest first — and filtering preserves it. */
export function filterTimelineItems(
  items: TimelineItem[],
  filters: TimelineFilters,
): TimelineItem[] {
  return items.filter((item) => matchesTimelineFilters(item, filters));
}

/**
 * One pass over the list for both dimensions.
 *
 * `knownVehicleIds` seeds a zero for every vehicle the user can reach, so a
 * vehicle with nothing in range reads "0" rather than dropping to the em dash
 * that means "not counted yet".
 */
export function buildTimelineFacets(
  items: TimelineItem[],
  filters: TimelineFilters,
  knownVehicleIds: string[] = [],
): TimelineFacets {
  const byType = Object.fromEntries(TimelineEventTypes.map((type) => [type, 0])) as Record<
    TimelineEventType,
    number
  >;
  const byVehicle: Record<string, number> = Object.fromEntries(
    knownVehicleIds.map((id) => [id, 0]),
  );

  for (const item of items) {
    // Shared by both dimensions; neither of them is being counted.
    if (!matchesDateRange(item, filters) || !matchesSearch(item, filters)) continue;

    if (matchesVehicle(item, filters)) byType[item.type] += 1;
    if (matchesEventType(item, filters)) {
      byVehicle[item.vehicleId] = (byVehicle[item.vehicleId] ?? 0) + 1;
    }
  }

  return {
    total: TimelineEventTypes.reduce((sum, type) => sum + byType[type], 0),
    byType,
    byVehicle,
  };
}
