import { afterEach, describe, expect, test, vi } from "vitest";
import { renderWithApp } from "@/test/renderWithApp";
import { buildCompletedTodo, buildTodo } from "@/test/todo-factories.ts";
import { mockTodoApi } from "@/test/todo-api-mock.ts";
import { api } from "@/lib/api";
import { useModalStore } from "@/stores/modal";
import VehicleTodosView from "./VehicleTodosView.vue";

afterEach(() => vi.restoreAllMocks());

/**
 * The integration pass over the whole page: toolbar, sections and queries
 * together. The open/completed sections themselves are a shared component with
 * their own suite (TodoSections.spec.ts), so the behaviours below overlap it on
 * purpose — here they prove the page actually mounts and feeds that component.
 */
function renderView() {
  return renderWithApp(VehicleTodosView);
}

describe("VehicleTodosView", () => {
  describe("data states", () => {
    test("shows a loading spinner while active todos are loading", async () => {
      // A GET that never settles keeps the query in its pending state.
      vi.spyOn(api, "get").mockReturnValue(new Promise(() => {}));
      const screen = renderView();

      await expect.element(screen.getByRole("status", { name: "Loading" })).toBeVisible();
    });

    test("shows the empty state when there are no todos", async () => {
      mockTodoApi({ active: [] });
      const screen = renderView();

      await expect.element(screen.getByText("No todos yet")).toBeVisible();
    });

    test("renders the open todos", async () => {
      mockTodoApi({
        active: [buildTodo({ title: "Change oil" }), buildTodo({ title: "Check brakes" })],
      });
      const screen = renderView();

      await expect.element(screen.getByText("Change oil")).toBeVisible();
      await expect.element(screen.getByText("Check brakes")).toBeVisible();
    });
  });

  describe("completed section", () => {
    test("shows recently completed todos alongside the open ones", async () => {
      mockTodoApi({
        active: [buildTodo({ title: "Change oil" })],
        completedRecent: [buildCompletedTodo({ title: "Replaced wipers" })],
      });
      const screen = renderView();

      await expect.element(screen.getByText("Change oil")).toBeVisible();
      await expect.element(screen.getByText("Replaced wipers")).toBeVisible();
    });

    test("is hidden when nothing has been completed", async () => {
      mockTodoApi({ active: [buildTodo({ title: "Change oil" })] });
      const screen = renderView();

      await expect.element(screen.getByText("Change oil")).toBeVisible();
      await expect.element(screen.getByText(/^Completed/)).not.toBeInTheDocument();
    });

    test("Show all reveals history older than the preview window", async () => {
      const recent = buildCompletedTodo({ title: "Replaced wipers" });
      mockTodoApi({
        active: [buildTodo({ title: "Change oil" })],
        completedRecent: [recent],
        completedAll: [recent, buildCompletedTodo({ title: "Old brake job" })],
      });
      const screen = renderView();

      // The button advertises the full history count, not the preview length.
      await screen.getByRole("button", { name: "Show all 2" }).click();

      await expect.element(screen.getByText("Old brake job")).toBeVisible();
      await expect.element(screen.getByText("Replaced wipers")).toBeVisible();
    });
  });

  describe("search", () => {
    test("filters the visible todos by the search query", async () => {
      mockTodoApi({
        active: [
          buildTodo({ title: "Oil change", description: "synthetic 5w30" }),
          buildTodo({ title: "Rotate tires", description: "all four corners" }),
        ],
      });
      const screen = renderView();

      // Both are visible before any search narrows the list.
      await expect.element(screen.getByText("Oil change")).toBeVisible();
      await expect.element(screen.getByText("Rotate tires")).toBeVisible();

      await screen.getByRole("textbox", { name: /search/ }).fill("oil");
      await expect.element(screen.getByText("Oil change")).toBeVisible();
      await expect.element(screen.getByText("Rotate tires")).not.toBeInTheDocument();
    });
  });

  describe("interactions", () => {
    test("clicking Create To-do opens the createTodo modal", async () => {
      mockTodoApi({ active: [] });
      const screen = renderView();

      await screen.getByRole("button", { name: /create todo/i }).click();

      expect(useModalStore().onOpen).toHaveBeenCalledWith("createTodo");
    });
  });
});
