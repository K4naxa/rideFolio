import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { Todo } from "@repo/validation";
import { renderWithApp } from "@/test/renderWithApp.ts";
import { buildCompletedTodo } from "@/test/todo-factories.ts";
import { useModalStore } from "@/stores/modal.ts";
import { api } from "@/lib/api.ts";
import { formatDate } from "@/lib/utils/date.ts";
import TodoCompletedRow from "@/features/todos/components/TodoCompletedRow.vue";

// The row itself no longer forks on viewport, but the menu inside it does.
// Pinning the query keeps the row's own behaviour independent of window size.
const { viewport } = vi.hoisted(() => ({ viewport: { isMobile: false } }));
vi.mock("@/lib/composables/useMediaQuery.ts", async () => {
  const { ref } = await import("vue");
  return { useIsMobile: () => ref(viewport.isMobile) };
});

beforeEach(() => {
  viewport.isMobile = false;
});
afterEach(() => vi.restoreAllMocks());

function renderRow(values?: Partial<Todo>, props: Record<string, unknown> = {}) {
  const todo = buildCompletedTodo(values);
  const screen = renderWithApp(TodoCompletedRow, { props: { todo, ...props } });
  return { screen, todo };
}

describe("TodoCompletedRow", () => {
  describe("rendering", () => {
    test("strikes the title through", async () => {
      const { screen } = renderRow({ title: "Replaced wipers" });

      await expect.element(screen.getByText("Replaced wipers")).toHaveClass("line-through");
    });

    test("renders the date the work was done", async () => {
      const date = new Date("2026-02-20T10:00:00Z");
      const { screen } = renderRow({
        completedData: { date, odometer: { value: 12_345, unit: "km" }, user: null },
      });

      await expect.element(screen.getByText(`done ${formatDate(date)}`)).toBeVisible();
    });

    test("omits the date when the completion never recorded one", async () => {
      const { screen } = renderRow({
        completedData: { date: null, odometer: { value: 12_345, unit: "km" }, user: null },
      });

      await expect.element(screen.getByText(/^done /)).not.toBeInTheDocument();
    });

    test("shows the vehicle name when the list spans several vehicles", async () => {
      const { screen } = renderRow({}, { vehicleName: "Land Cruiser" });

      await expect.element(screen.getByText("Land Cruiser")).toBeVisible();
    });

    test("omits the vehicle name on a single-vehicle list", async () => {
      const { screen } = renderRow();

      await expect.element(screen.getByText("Land Cruiser")).not.toBeInTheDocument();
    });

    test("shows the checkbox already ticked", async () => {
      const { screen } = renderRow({ title: "Replaced wipers" });

      await expect
        .element(screen.getByRole("checkbox", { name: "Mark Replaced wipers as incomplete" }))
        .toBeChecked();
    });
  });

  describe("interactions", () => {
    // Done work is history: there is nothing to expand, so the row goes straight
    // to the detail dialog on every breakpoint.
    test("clicking the row opens the detail dialog on desktop", async () => {
      const { screen, todo } = renderRow();

      await screen.getByTestId("todoItem").click();

      expect(useModalStore().onOpen).toHaveBeenCalledWith("todoDetails", todo.id);
    });

    test("clicking the row opens the detail dialog on mobile too", async () => {
      viewport.isMobile = true;
      const { screen, todo } = renderRow();

      await screen.getByTestId("todoItem").click();

      expect(useModalStore().onOpen).toHaveBeenCalledWith("todoDetails", todo.id);
    });

    test("unticking the checkbox reopens the todo", async () => {
      const patch = vi.spyOn(api, "patch").mockResolvedValue({ data: {} });
      const { screen, todo } = renderRow({ title: "Replaced wipers" });

      await screen.getByRole("checkbox", { name: "Mark Replaced wipers as incomplete" }).click();

      await vi.waitFor(() =>
        expect(patch).toHaveBeenCalledWith(`/todos/${todo.id}/toggle`, { complete: false }),
      );
    });

    test("unticking the checkbox does not also open the detail dialog", async () => {
      vi.spyOn(api, "patch").mockResolvedValue({ data: {} });
      const { screen } = renderRow({ title: "Replaced wipers" });

      await screen.getByRole("checkbox", { name: "Mark Replaced wipers as incomplete" }).click();

      expect(useModalStore().onOpen).not.toHaveBeenCalled();
    });
  });
});
