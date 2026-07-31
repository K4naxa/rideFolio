import { describe, expect, test } from "vitest";
import { buildDueDate, buildDueOdometer, buildTodo } from "@/test/todo-factories.ts";
import { useTodoFilters } from "./useTodoFilters.ts";

const inDays = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);
const dueIn = (days: number) => buildDueDate({ date: inDays(days), overdue: days < 0 });

const titles = (todos: ReturnType<typeof buildTodo>[]) => todos.map((todo) => todo.title);

const overdue = buildTodo({ title: "overdue", dueDate: dueIn(-2) });
const soon = buildTodo({ title: "soon", dueDate: dueIn(3) });
const later = buildTodo({ title: "later", dueDate: dueIn(120) });
const backlog = buildTodo({ title: "backlog" });
const all = [later, backlog, overdue, soon];

describe("due filters", () => {
  test("nothing selected leaves the list alone", () => {
    const filters = useTodoFilters();

    expect(filters.isFiltered).toBe(false);
    expect(titles(filters.apply(all))).toHaveLength(all.length);
  });

  test("a selected bucket keeps only that bucket", () => {
    const filters = useTodoFilters();
    filters.toggleDue("overdue");

    expect(filters.isFiltered).toBe(true);
    expect(filters.activeCount).toBe(1);
    expect(titles(filters.apply(all))).toEqual(["overdue"]);
  });

  test("selected buckets are OR-ed, not AND-ed", () => {
    const filters = useTodoFilters();
    filters.toggleDue("overdue");
    filters.toggleDue("none");

    expect(titles(filters.apply(all))).toEqual(["overdue", "backlog"]);
  });

  test("toggling the same bucket twice puts it back", () => {
    const filters = useTodoFilters();
    filters.toggleDue("soon");
    filters.toggleDue("soon");

    expect(filters.isActive("soon")).toBe(false);
    expect(filters.isFiltered).toBe(false);
  });

  test("clear drops the filters and the sort back to the default", () => {
    const filters = useTodoFilters();
    filters.toggleDue("later");
    filters.setSort("alphabetical");
    filters.clear();

    expect(filters.due).toEqual([]);
    expect(filters.sort).toBe("due");
  });
});

describe("sorting", () => {
  test("defaults to urgency: overdue first, undated last", () => {
    const filters = useTodoFilters();

    expect(titles(filters.apply(all))).toEqual(["overdue", "soon", "later", "backlog"]);
  });

  test("newest and oldest use the creation date", () => {
    const old = buildTodo({ title: "old", createdData: { date: inDays(-30), user: null } });
    const recent = buildTodo({ title: "recent", createdData: { date: inDays(-1), user: null } });
    const filters = useTodoFilters();

    filters.setSort("newest");
    expect(titles(filters.apply([old, recent]))).toEqual(["recent", "old"]);

    filters.setSort("oldest");
    expect(titles(filters.apply([old, recent]))).toEqual(["old", "recent"]);
  });

  test("due odometer ranks by distance left, with the undistanced last", () => {
    const near = buildTodo({ title: "near", dueOdometer: buildDueOdometer({ remaining: 100 }) });
    const far = buildTodo({ title: "far", dueOdometer: buildDueOdometer({ remaining: 5_000 }) });
    const filters = useTodoFilters();
    filters.setSort("dueOdometer");

    expect(titles(filters.apply([backlog, far, near]))).toEqual(["near", "far", "backlog"]);
  });

  test("alphabetical ignores every deadline", () => {
    const filters = useTodoFilters();
    filters.setSort("alphabetical");

    expect(titles(filters.apply(all))).toEqual(["backlog", "later", "overdue", "soon"]);
  });

  test("sorting does not reorder the caller's array", () => {
    const filters = useTodoFilters();
    const input = [later, overdue];
    filters.setSort("due");

    filters.apply(input);

    expect(titles(input)).toEqual(["later", "overdue"]);
  });
});
