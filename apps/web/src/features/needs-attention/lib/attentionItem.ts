import type { RouteLocationRaw } from "vue-router";
import type { IconProps } from "@/components/icons/Icon.vue";
import { DUE_SOON_DISTANCE } from "@/features/todos/todoDueBuckets.ts";

export type AttentionSeverity = "overdue" | "soon" | "upcoming";

/**
 * One row of the dashboard's Needs attention card.
 *
 * Source-agnostic on purpose: todos are the only source today, but reminder occurrences
 * (service intervals, insurance / inspection expiry) will produce the same shape and drop
 * into the same ranked list without the card changing.
 */
export type AttentionItem = {
  /** `${source}:${recordId}` — unique across sources. */
  id: string;
  source: "todo" | "reminder";
  recordId: string;
  severity: AttentionSeverity;
  vehicleId: string;
  vehicleName: string;
  icon: IconProps["name"];
  title: string;
  detail: string;
  to: RouteLocationRaw;
  /** The sort key: negative once past due, +Infinity when the deadline is not a date. */
  daysUntilDue: number;
  /** Tie-break for distance deadlines, which have no day count to sort on. */
  distanceUntilDue: number | null;
};

/**
 * How far ahead a deadline counts as needing attention. Hard-coded for now; the composable
 * takes both as options so a user preference can override them later.
 *
 * Deliberately tighter than DUE_SOON_DAYS (the To-dos page buckets): the dashboard is for
 * what needs doing now, not what is merely on the horizon.
 */
export const ATTENTION_WINDOW_DAYS = 14;
export const ATTENTION_WINDOW_DISTANCE = DUE_SOON_DISTANCE;

export type AttentionWindows = { days: number; distance: number };

/**
 * Mobile never scrolls the card, so its rows have to fit; desktop scrolls, so it can
 * carry more. "Coming up" only fills whatever the attention rows leave free.
 */
export const DISPLAY_LIMITS = {
  mobile: { attention: 5, comingUp: 2 },
  desktop: { attention: 10, comingUp: 3 },
} as const;

export type DisplayLimits = { attention: number; comingUp: number };
