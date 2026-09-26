import { describe, expect, test } from "vitest";
import { buildDueDate, buildDueOdometer, buildTodo } from "@/test/todo-factories.ts";
import type { AttentionItem } from "./attentionItem.ts";
import { rankAttentionItems, splitForDisplay, todoAttentionItem } from "./attentionRules.ts";

const NOW = new Date("2026-06-01T12:00:00Z").getTime();
const inDays = (days: number) => new Date(NOW + days * 24 * 60 * 60 * 1000);
const dueIn = (days: number) => buildDueDate({ date: inDays(days), overdue: days < 0 });

const WINDOWS = { days: 14, distance: 2_000 };
const VEHICLE: { name: string; odometer: number | null } = { name: "Golf", odometer: 10_000 };

const itemFor = (todo = buildTodo(), vehicle = VEHICLE) => todoAttentionItem(todo, vehicle, WINDOWS, NOW);

describe("todoAttentionItem", () => {
  test("an undated todo is backlog and never needs attention", () => {
    expect(itemFor(buildTodo())).toBeNull();
  });

  test("R1: a passed date is overdue, counted in days", () => {
    expect(itemFor(buildTodo({ dueDate: dueIn(-12) }))).toMatchObject({
      severity: "overdue",
      detail: "12 days overdue",
      daysUntilDue: -12,
    });
  });

  test("R2: a passed odometer target is overdue by the distance past it", () => {
    const todo = buildTodo({ dueOdometer: buildDueOdometer({ value: 9_660, overdue: true }) });
    expect(itemFor(todo)).toMatchObject({ severity: "overdue", detail: "340 km past due" });
  });

  test("R3: a date inside the window is soon, outside it is upcoming", () => {
    expect(itemFor(buildTodo({ dueDate: dueIn(9) }))).toMatchObject({ severity: "soon", detail: "in 9 days" });
    expect(itemFor(buildTodo({ dueDate: dueIn(20) }))?.severity).toBe("upcoming");
  });

  test("R4: a runway inside the distance window is soon, outside it is upcoming", () => {
    const near = buildTodo({ dueOdometer: buildDueOdometer({ value: 10_340 }) });
    const far = buildTodo({ dueOdometer: buildDueOdometer({ value: 15_000 }) });

    expect(itemFor(near)).toMatchObject({ severity: "soon", detail: "in 340 km" });
    expect(itemFor(far)?.severity).toBe("upcoming");
  });

  test("runway is measured in the vehicle's own units, not the server's km", () => {
    // A mile vehicle: server `remaining` is in km, but value and reading are both miles.
    const todo = buildTodo({ dueOdometer: buildDueOdometer({ value: 10_500, unit: "mi", remaining: 804 }) });
    expect(itemFor(todo)?.detail).toBe("in 500 mi");
  });

  test("a todo with both deadlines is shown by the more urgent one", () => {
    const todo = buildTodo({
      dueDate: dueIn(60),
      dueOdometer: buildDueOdometer({ value: 9_800, overdue: true }),
    });
    expect(itemFor(todo)).toMatchObject({ severity: "overdue", icon: "odoDistance" });
  });

  test("an odometer target with no reading to measure against is skipped", () => {
    const todo = buildTodo({ dueOdometer: buildDueOdometer({ value: 12_000 }) });
    expect(itemFor(todo, { name: "Golf", odometer: null })).toBeNull();
  });
});

describe("rankAttentionItems", () => {
  const item = (id: string, severity: AttentionItem["severity"], days: number, distance: number | null = null) =>
    ({ id, severity, daysUntilDue: days, distanceUntilDue: distance }) as AttentionItem;

  test("overdue (most past first), then soon (nearest first), then upcoming", () => {
    const ranked = rankAttentionItems([
      item("upcoming", "upcoming", 40),
      item("soon-far", "soon", 10),
      item("overdue-recent", "overdue", -2),
      item("soon-near", "soon", 3),
      item("overdue-old", "overdue", -20),
    ]);

    expect(ranked.map((i) => i.id)).toEqual(["overdue-old", "overdue-recent", "soon-near", "soon-far", "upcoming"]);
  });

  test("distance-only items sort behind dated ones in a tier, then by runway", () => {
    const ranked = rankAttentionItems([
      item("odo-far", "soon", Infinity, 1_500),
      item("dated", "soon", 5),
      item("odo-near", "soon", Infinity, 200),
    ]);

    expect(ranked.map((i) => i.id)).toEqual(["dated", "odo-near", "odo-far"]);
  });
});

describe("splitForDisplay", () => {
  const many = (severity: AttentionItem["severity"], count: number) =>
    Array.from({ length: count }, (_, i) => ({ id: `${severity}-${i}`, severity }) as AttentionItem);

  test("caps attention rows and reports what was hidden", () => {
    const result = splitForDisplay([...many("overdue", 7), ...many("upcoming", 3)], { attention: 5, comingUp: 2 });

    expect(result.attention).toHaveLength(5);
    expect(result.hiddenCount).toBe(2);
    expect(result.attentionTotal).toBe(7);
    expect(result.comingUp).toHaveLength(0);
  });

  test("coming up only fills the slots attention leaves free", () => {
    const result = splitForDisplay([...many("soon", 4), ...many("upcoming", 3)], { attention: 5, comingUp: 2 });
    expect(result.comingUp).toHaveLength(1);
  });

  test("coming up is capped even when attention is empty", () => {
    const result = splitForDisplay(many("upcoming", 6), { attention: 10, comingUp: 3 });
    expect(result.comingUp).toHaveLength(3);
  });
});
