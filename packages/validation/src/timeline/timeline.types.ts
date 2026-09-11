import type { Measurement } from "../core";

export const TimelineEventTypes = ["refill", "serviceRecord", "todo"] as const;
export type TimelineEventType = (typeof TimelineEventTypes)[number];

/**
 * One row of the ledger — a projection, not an entity.
 *
 * Deliberately NOT `Refill` / `ServiceRecord` / `Todo`. Those are what the detail
 * dialogs fetch by id, and carrying them here made every row pay for the
 * logger's four image variants and a full parts tree that the list never
 * renders — about four fifths of the response. Everything below is read by
 * TimelineRow, useTimelineGroups or the client-side filters; nothing else
 * belongs in it.
 */
type TimelineEntry = {
  id: string;
  vehicleId: string;
  /** The instant the row sorts and groups by: logged date, or completion. */
  timestamp: Date;
  /** Hoisted so a month band can sum without a per-type switch. */
  cost: number | null;
};

export interface TimelineRefillItem extends TimelineEntry {
  type: "refill";
  fuelVolume: Measurement;
  odometer: Measurement;
  /** Null on a vehicle's first refill — there is no period to divide yet. */
  consumption: Measurement | null;
  /** Search only; the row never prints refill notes. */
  notes: string | null;
}

export interface TimelineServiceRecord extends TimelineEntry {
  type: "serviceRecord";
  title: string;
  odometer: Measurement;
  serviceProvider: string | null;
  /** The strip says "3 parts"; which parts is the dialog's business. */
  partCount: number;
  /** Search only. */
  notes: string | null;
}

export interface TimelineTodoItem extends TimelineEntry {
  type: "todo";
  title: string;
  /** Search only. */
  description: string | null;
}

export type TimelineItem = TimelineRefillItem | TimelineServiceRecord | TimelineTodoItem;
