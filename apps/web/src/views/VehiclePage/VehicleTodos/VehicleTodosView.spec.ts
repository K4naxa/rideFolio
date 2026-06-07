import { afterEach, describe, expect, test, vi } from "vitest";
import { renderWithApp } from "@/test/renderWithApp";
import { api } from "@/lib/api";
import { useModalStore } from "@/stores/modal";
import VehicleTodosView from "./VehicleTodosView.vue";
import type { BaseTodo } from "@repo/validation";

afterEach(() => vi.restoreAllMocks());

function makeTodo(values?: Partial<BaseTodo>): BaseTodo {
  return {
    id: crypto.randomUUID(),
    title: values?.title ?? "todo title",
    description: values?.description ?? "test description",
    dueDate: values?.dueDate ?? null,
    dueOdometer: values?.dueOdometer ?? null,
    vehicleId: values?.vehicleId ?? crypto.randomUUID(),
    isCompleted: values?.isCompleted ?? false,
    completedData: values?.completedData ?? null,
    createdData: { date: new Date(), user: { name: "test user", id: crypto.randomUUID(), image: null } },
  };
}

// Stubs the axios GET layer that `fetchApi` sits on. The view's queries hit
// `/todos/active` and `/todos/completed`; we answer each by URL so the REAL
// query composables resolve our data. fetchApi returns `response.data`, so the
// resolved shape mirrors an axios response.
function mockTodos({ active = [], completed = [] }: { active?: BaseTodo[]; completed?: BaseTodo[] } = {}) {
  vi.spyOn(api, "get").mockImplementation((url: string) => {
    if (url === "/todos/active") return Promise.resolve({ data: active });
    if (url === "/todos/completed") return Promise.resolve({ data: completed });
    return Promise.resolve({ data: [] });
  });
}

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
      mockTodos({ active: [] });
      const screen = renderView();

      await expect.element(screen.getByText("No todos found")).toBeVisible();
    });

    test("renders the active todos by default", async () => {
      mockTodos({
        active: [makeTodo({ title: "Change oil" }), makeTodo({ title: "Check brakes" })],
        completed: [makeTodo({ title: "Replaced wipers", isCompleted: true })],
      });
      const screen = renderView();

      await expect.element(screen.getByText("Change oil")).toBeVisible();
      await expect.element(screen.getByText("Check brakes")).toBeVisible();
      // A completed item should not appear on the active tab.
      await expect.element(screen.getByText("Replaced wipers")).not.toBeInTheDocument();
    });
  });

  describe("tabs", () => {
    test("switching to the Completed tab shows completed todos", async () => {
      mockTodos({
        active: [makeTodo({ title: "Change oil" })],
        completed: [makeTodo({ title: "Replaced wipers", isCompleted: true })],
      });
      const screen = renderView();

      await screen.getByRole("button", { name: "Completed" }).click();

      await expect.element(screen.getByText("Replaced wipers")).toBeVisible();
      await expect.element(screen.getByText("Change oil")).not.toBeInTheDocument();
    });
  });

  describe("search", () => {
    test("filters the visible todos by the search query", async () => {
      mockTodos({
        active: [
          makeTodo({ title: "Oil change", description: "synthetic 5w30" }),
          makeTodo({ title: "Rotate tires", description: "all four corners" }),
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
      mockTodos({ active: [] });
      const screen = renderView();

      await screen.getByRole("button", { name: /create to-do/i }).click();

      expect(useModalStore().onOpen).toHaveBeenCalledWith("createTodo");
    });
  });
});
