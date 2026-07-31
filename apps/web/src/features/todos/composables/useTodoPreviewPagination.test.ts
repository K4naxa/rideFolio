import { describe, expect, it } from "vitest";
import { ref } from "vue";
import type { Todo } from "@repo/validation";
import { useTodoPreviewPagination } from "./useTodoPreviewPagination";

/**
 * Minimal Todo factory. The composable only reads `dueDate.overdue` and
 * `dueOdometer.overdue` (plus array length), so we build the smallest shape
 * that satisfies the logic and cast — no need for a fully populated todo.
 */
function makeTodos(count: number, overdue = false): Todo[] {
  return Array.from(
    { length: count },
    (_, i) =>
      ({
        id: String(i),
        title: `Todo ${i}`,
        dueDate: overdue ? { date: new Date(), overdue: true } : null,
        dueOdometer: null,
      }) as unknown as Todo,
  );
}

describe("useTodoPreviewPagination", () => {
  it("shows the first 10 items by default and signals more are available", () => {
    const { visibleTodos, canLoadMore } = useTodoPreviewPagination(ref(makeTodos(15)));

    expect(visibleTodos.value).toHaveLength(10);
    expect(canLoadMore.value).toBe(true);
  });

  it("reveals 10 more items each time loadMore is called", () => {
    const { visibleTodos, loadMore, canLoadMore } = useTodoPreviewPagination(ref(makeTodos(25)));

    loadMore();
    expect(visibleTodos.value).toHaveLength(20);

    loadMore();
    expect(visibleTodos.value).toHaveLength(25);
    expect(canLoadMore.value).toBe(false);
  });

  it("expands the initial window so every overdue todo is visible without loading more", () => {
    // 8 overdue todos exist. The preview should surface all of them immediately —
    // an overdue item the user can't see is a missed reminder, so the initial
    // window grows past the default 5 to fit them.
    const { visibleTodos, canLoadMore } = useTodoPreviewPagination(ref(makeTodos(8, true)));

    expect(visibleTodos.value).toHaveLength(8);
    expect(canLoadMore.value).toBe(false);
  });
});
