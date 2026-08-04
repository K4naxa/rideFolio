import { describe, expect, test } from "vitest";
import { buildDueDate, buildDueOdometer, buildTodo } from "@/test/todo-factories.ts";
import { formatDate } from "@/lib/utils/date.ts";
import { formatOdometerDue, getDueSignals } from "./useTodoDueFormatting.ts";

describe("formatOdometerDue", () => {
  test("counts the distance still to run", () => {
    expect(formatOdometerDue(buildDueOdometer({ remaining: 500, unit: "km" }))).toBe("in 500 km");
  });

  test("counts back up once the target is passed", () => {
    const due = buildDueOdometer({ remaining: -300, overdue: true, unit: "km" });

    expect(formatOdometerDue(due)).toBe("300 km ago");
  });

  test("a reached target has no distance left to name", () => {
    const due = buildDueOdometer({ remaining: 0, overdue: true, unit: "km" });

    expect(formatOdometerDue(due)).toBe("now");
  });

  test("says nothing without a reading to measure against", () => {
    expect(formatOdometerDue(null)).toBeNull();
    expect(formatOdometerDue(buildDueOdometer({ remaining: null }))).toBeNull();
  });
});

describe("getDueSignals", () => {
  const date = new Date("2026-03-15T10:00:00Z");

  test("returns both deadlines, calendar first", () => {
    const todo = buildTodo({
      dueDate: buildDueDate({ date }),
      dueOdometer: buildDueOdometer({ remaining: 500, unit: "km" }),
    });

    expect(getDueSignals(todo).map((signal) => signal.kind)).toEqual(["date", "odometer"]);
    expect(getDueSignals(todo).map((signal) => signal.text)).toEqual([
      formatDate(date),
      "in 500 km",
    ]);
  });

  test("spells the deadline out for screen readers, since the icon carries it visually", () => {
    const todo = buildTodo({ dueOdometer: buildDueOdometer({ remaining: 500, unit: "km" }) });

    expect(getDueSignals(todo)[0]).toMatchObject({ label: "Due in 500 km", icon: "odoDistance" });
  });

  test("carries the overdue flag per deadline, not per todo", () => {
    const todo = buildTodo({
      dueDate: buildDueDate({ date, overdue: false }),
      dueOdometer: buildDueOdometer({ remaining: -100, overdue: true }),
    });

    expect(getDueSignals(todo).map((signal) => signal.overdue)).toEqual([false, true]);
  });

  test("returns nothing for a todo with no deadline", () => {
    expect(getDueSignals(buildTodo())).toEqual([]);
  });
});
