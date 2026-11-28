import { describe, expect, test } from "vitest";
import { buildRefillEvent, buildServiceEvent, buildTodoEvent } from "@/test/timeline-factories.ts";
import { groupByMonth } from "./timelineEntry.ts";

// Local-time constructors: months are calendar months in the viewer's zone.
const at = (y: number, m: number, d: number) => new Date(y, m, d, 12);

describe("groupByMonth", () => {
  test("keeps the input's newest-first order, one bucket per month", () => {
    const items = [
      buildRefillEvent({ timestamp: at(2026, 8, 24) }),
      buildServiceEvent({ timestamp: at(2026, 8, 2) }),
      buildRefillEvent({ timestamp: at(2026, 7, 31) }),
    ];

    const months = groupByMonth(items);

    expect(months.map((m) => m.label)).toEqual(["September 2026", "August 2026"]);
    expect(months.map((m) => m.items.length)).toEqual([2, 1]);
  });

  test("sums costs, treating a missing cost as nothing spent", () => {
    const months = groupByMonth([
      buildRefillEvent({ timestamp: at(2026, 8, 20), cost: 80.5 }),
      buildTodoEvent({ timestamp: at(2026, 8, 10), cost: null }),
      buildServiceEvent({ timestamp: at(2026, 8, 1), cost: 19.5 }),
    ]);

    expect(months[0]!.total).toBe(100);
  });

  test("separates the same month of different years", () => {
    const months = groupByMonth([
      buildRefillEvent({ timestamp: at(2026, 0, 5) }),
      buildRefillEvent({ timestamp: at(2025, 0, 5) }),
    ]);

    expect(months.map((m) => m.label)).toEqual(["January 2026", "January 2025"]);
  });

  test("an empty list has no months", () => {
    expect(groupByMonth([])).toEqual([]);
  });
});
