import { describe, expect, test, vi } from "vitest";
import { renderWithApp } from "@/test/renderWithApp.ts";
import TodosEmptyState from "@/features/todos/components/TodosEmptyState.vue";

function renderEmptyState(props: Record<string, unknown>) {
  const onCreate = vi.fn();
  const screen = renderWithApp(TodosEmptyState, { props: { onCreate, ...props } });
  return { screen, onCreate };
}

describe("TodosEmptyState", () => {
  describe("none", () => {
    test("invites the user to log their first todo", async () => {
      const { screen } = renderEmptyState({ variant: "none" });

      await expect.element(screen.getByText("No todos yet")).toBeVisible();
      await expect
        .element(screen.getByText("The noise to chase, the thing you keep meaning to fix."))
        .toBeVisible();
    });

    test("emits create when the action is clicked", async () => {
      const { screen, onCreate } = renderEmptyState({ variant: "none" });

      await screen.getByRole("button", { name: "New todo" }).click();

      expect(onCreate).toHaveBeenCalledOnce();
    });
  });

  describe("allDone", () => {
    test("credits the user with the completed count", async () => {
      const { screen } = renderEmptyState({ variant: "allDone", completedTotal: 3 });

      await expect.element(screen.getByText("Nothing open")).toBeVisible();
      await expect.element(screen.getByText("All 3 todos are done.")).toBeVisible();
    });

    test("still offers a way to add another", async () => {
      const { screen, onCreate } = renderEmptyState({ variant: "allDone", completedTotal: 3 });

      await screen.getByRole("button", { name: "New todo" }).click();

      expect(onCreate).toHaveBeenCalledOnce();
    });
  });

  describe("noMatch", () => {
    test("quotes the query back so the user can see what was searched", async () => {
      const { screen } = renderEmptyState({ variant: "noMatch", searchQuery: "brakes" });

      await expect.element(screen.getByText("No todos match 'brakes'")).toBeVisible();
    });

    test("offers no create action — the todo may well exist, just not here", async () => {
      const { screen } = renderEmptyState({ variant: "noMatch", searchQuery: "brakes" });

      await expect
        .element(screen.getByRole("button", { name: "New todo" }))
        .not.toBeInTheDocument();
    });
  });
});
