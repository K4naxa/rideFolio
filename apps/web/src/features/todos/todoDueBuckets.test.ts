import { describe, expect, test } from "vitest";
import { buildDueDate, buildDueOdometer, buildTodo } from "@/test/todo-factories.ts";
import { compareTodoUrgency, getTodoDueBucket, summarizeTodoDue } from "./todoDueBuckets.ts";

const NOW = new Date("2026-06-01T12:00:00Z").getTime();
const inDays = (days: number) => new Date(NOW + days * 24 * 60 * 60 * 1000);

const dueIn = (days: number) => buildDueDate({ date: inDays(days), overdue: days < 0 });

describe("getTodoDueBucket", () => {
  test("a todo with neither deadline is a backlog item", () => {
    expect(getTodoDueBucket(buildTodo(), NOW)).toBe("none");
  });

  test("a passed date is overdue", () => {
    expect(getTodoDueBucket(buildTodo({ dueDate: dueIn(-3) }), NOW)).toBe("overdue");
  });

  test("a passed odometer target is overdue, even with the date still ahead", () => {
    const todo = buildTodo({
      dueDate: dueIn(90),
      dueOdometer: buildDueOdometer({ overdue: true, remaining: -400 }),
    });

    expect(getTodoDueBucket(todo, NOW)).toBe("overdue");
  });

  test("inside the 30-day window is soon, outside it is later", () => {
    expect(getTodoDueBucket(buildTodo({ dueDate: dueIn(10) }), NOW)).toBe("soon");
    expect(getTodoDueBucket(buildTodo({ dueDate: dueIn(60) }), NOW)).toBe("later");
  });

  test("inside the 2 000 unit window is soon, outside it is later", () => {
    const near = buildTodo({ dueOdometer: buildDueOdometer({ remaining: 800 }) });
    const far = buildTodo({ dueOdometer: buildDueOdometer({ remaining: 9_000 }) });

    expect(getTodoDueBucket(near, NOW)).toBe("soon");
    expect(getTodoDueBucket(far, NOW)).toBe("later");
  });

  test("either window alone makes a two-deadline todo soon", () => {
    const todo = buildTodo({
      dueDate: dueIn(200),
      dueOdometer: buildDueOdometer({ remaining: 100 }),
    });

    expect(getTodoDueBucket(todo, NOW)).toBe("soon");
  });

  test("an odometer target with no reading to measure against is not a deadline", () => {
    const todo = buildTodo({ dueOdometer: buildDueOdometer({ remaining: null }) });

    expect(getTodoDueBucket(todo, NOW)).toBe("none");
  });
});

describe("summarizeTodoDue", () => {
  test("counts every todo into exactly one bucket", () => {
    const summary = summarizeTodoDue(
      [
        buildTodo({ dueDate: dueIn(-1) }),
        buildTodo({ dueDate: dueIn(5) }),
        buildTodo({ dueDate: dueIn(120) }),
        buildTodo(),
        buildTodo(),
      ],
      NOW,
    );

    expect(summary).toEqual({ overdue: 1, soon: 1, later: 1, none: 2, total: 5 });
  });
});

describe("compareTodoUrgency", () => {
  const sorted = (todos: ReturnType<typeof buildTodo>[]) =>
    [...todos].sort((a, b) => compareTodoUrgency(a, b, NOW)).map((todo) => todo.title);

  test("ranks by bucket before anything else", () => {
    const backlog = buildTodo({ title: "backlog" });
    const later = buildTodo({ title: "later", dueDate: dueIn(90) });
    const soon = buildTodo({ title: "soon", dueDate: dueIn(2) });
    const overdue = buildTodo({ title: "overdue", dueDate: dueIn(-10) });

    expect(sorted([backlog, later, soon, overdue])).toEqual([
      "overdue",
      "soon",
      "later",
      "backlog",
    ]);
  });

  test("inside a bucket the nearer date wins", () => {
    const near = buildTodo({ title: "near", dueDate: dueIn(2) });
    const far = buildTodo({ title: "far", dueDate: dueIn(20) });

    expect(sorted([far, near])).toEqual(["near", "far"]);
  });

  test("a dated todo outranks a distance-only one — the two are not comparable", () => {
    const dated = buildTodo({ title: "dated", dueDate: dueIn(20) });
    const distance = buildTodo({
      title: "distance",
      dueOdometer: buildDueOdometer({ remaining: 100 }),
    });

    expect(sorted([distance, dated])).toEqual(["dated", "distance"]);
  });

  test("distance-only todos are ranked by what is left", () => {
    const near = buildTodo({ title: "near", dueOdometer: buildDueOdometer({ remaining: 200 }) });
    const far = buildTodo({ title: "far", dueOdometer: buildDueOdometer({ remaining: 1_500 }) });

    expect(sorted([far, near])).toEqual(["near", "far"]);
  });
});
