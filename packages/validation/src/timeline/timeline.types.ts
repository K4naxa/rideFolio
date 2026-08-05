import type { Refill } from "../refill";
import type { Maintenance } from "../maintenance";
import type { Todo } from "../todo";

export const TimelineEventTypes = ["refill", "maintenance", "todo"] as const;
export type TimelineEventType = (typeof TimelineEventTypes)[number];

// Discriminated union types for each event
export interface TimelineRefillItem {
  type: "refill";
  timestamp: Date;
  data: Refill;
}

export interface TimelineMaintenanceItem {
  type: "maintenance";
  timestamp: Date;
  data: Maintenance;
}

export interface TimelineTodoCompletedItem {
  type: "todo";
  timestamp: Date;
  data: Todo;
}

export type TimelineItem =
  | TimelineRefillItem
  | TimelineMaintenanceItem
  | TimelineTodoCompletedItem;

export type TimelineResponse = {
  items: TimelineItem[];
  nextCursor: Date | null;
  hasMore: boolean;
};

/** One month's worth of the filtered timeline, for the jump index. */
export type TimelineMonth = {
  /** `YYYY-MM` — the same key the client groups its rows under. */
  key: string;
  year: number;
  /** 1-12. */
  month: number;
  count: number;
  /** Summed cost of the month's entries, or null when none carry one. */
  cost: number | null;
};

