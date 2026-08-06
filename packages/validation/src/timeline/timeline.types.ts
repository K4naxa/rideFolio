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



export type TimelineFacets = {
  total: number;
  byType: Record<TimelineEventType, number>;
  byVehicle: Record<string, number>;
};