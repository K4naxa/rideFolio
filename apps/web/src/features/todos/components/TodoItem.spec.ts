import { afterEach, describe, expect, test, vi } from "vitest";
import { renderWithApp } from "@/test/renderWithApp";
import { api } from "@/lib/api";
import { queryKeys } from "@/lib/queries/queryKeys";
import { useModalStore } from "@/stores/modal";
import TodoItem from "./TodoItem.vue";
import type { BaseTodo, TAccessibleVehicle, TodoDueOdometer } from "@repo/validation";

afterEach(() => vi.restoreAllMocks());

function createTodo(values?: Partial<BaseTodo>): BaseTodo {
  return {
    id: crypto.randomUUID(),
    title: values?.title ?? "todo title",
    description: values?.description ?? "test description",
    dueDate: values?.dueDate ?? null,
    dueOdometer: values?.dueOdometer ?? null,
    vehicleId: crypto.randomUUID(),
    isCompleted: values?.isCompleted ?? false,
    completedData: values?.completedData ?? null,
    createdData: { date: new Date(), user: { name: "test user", id: crypto.randomUUID(), image: null } },
  };
}

// Returns the todo (tests assert against its id) and the queryClient (to seed reads). `screen` carries both the locators and `.queryClient`.
function renderTodo(values?: Partial<BaseTodo>, extraProps: Record<string, unknown> = {}) {
  const todo = createTodo(values);
  const screen = renderWithApp(TodoItem, { props: { todo, ...extraProps } });
  return { screen, todo };
}

describe("TodoItem", () => {
  describe("rendering", () => {
    test("renders the title and description", async () => {
      const { screen } = renderTodo({ title: "test title", description: "test description" });

      await expect.element(screen.getByText("test title")).toBeVisible();
      await expect.element(screen.getByText("test description")).toBeVisible();
    });

    test("renders a bare todo (no description, no due info) without crashing", async () => {
      const { screen } = renderTodo({ title: "just a title", description: null });

      await expect.element(screen.getByText("just a title")).toBeVisible();
    });
  });

  describe("due information formatting", () => {
    test("shows how far PAST an overdue odometer reading is", async () => {
      const { screen } = renderTodo({
        dueOdometer: { value: 50_000, unit: "km", overdue: true, remaining: -200 } as TodoDueOdometer,
      });

      await expect.element(screen.getByText(/200 km ago/)).toBeVisible();
    });

    test("shows how far UNTIL an upcoming odometer reading is", async () => {
      const { screen } = renderTodo({
        dueOdometer: { value: 50_000, unit: "km", overdue: false, remaining: 300 } as TodoDueOdometer,
      });

      await expect.element(screen.getByText(/in 300 km/)).toBeVisible();
    });

    test("show how far PAST an overdue date is", async () => {
      const { screen } = renderTodo({
        dueDate: { date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7), overdue: true },
      });

      await expect.element(screen.getByText("last week")).toBeVisible();
    });

    test("show how far UNTIL an upcoming date is", async () => {
      const { screen } = renderTodo({
        dueDate: { date: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7), overdue: false },
      });

      await expect.element(screen.getByText("next week")).toBeVisible();
    });
  });

  describe("collapsible state", () => {
    test("Description is collapsed by default", async () => {
      const { screen, todo } = renderTodo(
        {
          description: "this is a test description to test the collapsible state",
        },
        {
          collapsible: true,
        },
      );

      await expect.element(screen.getByText(todo.description!)).toHaveAttribute("aria-hidden", "true");
    });

    test('description is expanded when "Show more" is clicked', async () => {
      const { screen, todo } = renderTodo(
        {
          title: "todo title",
          description: "this is a test description to test the collapsible state",
        },
        {
          collapsible: true,
        },
      );
      await expect.element(screen.getByText(todo.description!)).toHaveAttribute("aria-hidden", "true");

      await screen.getByRole("button", { name: "Toggle description" }).click();

      await expect.element(screen.getByText(todo.description!)).toHaveAttribute("aria-hidden", "false");
    });
  });

  describe("completed state", () => {
    test("renders the checkbox in a checked state for a completed todo", async () => {
      const { screen } = renderTodo({ isCompleted: true });

      await expect.element(screen.getByRole("checkbox")).toBeChecked();
    });
  });

  describe("interactions", () => {
    // Real mutation chain runs; only axios is faked. We assert the request the
    // component would actually send.
    test("toggling the checkbox sends a toggle request for the todo", async () => {
      const patch = vi.spyOn(api, "patch").mockResolvedValue({ data: createTodo({ isCompleted: true }) });
      const { screen, todo } = renderTodo({ isCompleted: false });

      await screen.getByRole("checkbox").click();

      await vi.waitFor(() => expect(patch).toHaveBeenCalledWith(`/todos/${todo.id}/toggle`, { complete: true }));
    });

    test("clicking the title opens the details modal for that todo", async () => {
      const { screen, todo } = renderTodo({ title: "Change oil" });

      await screen.getByRole("button", { hasText: todo.title }).click();

      expect(useModalStore().onOpen).toHaveBeenCalledWith("todoDetails", todo.id);
    });
  });

  describe("vehicle name", () => {
    // No mock of useGetVehicleInfo — we seed the cache its query reads from, so
    // the real composable resolves the name.
    test("shows the vehicle name when showVehicleName is set", async () => {
      const { screen, todo } = renderTodo({}, { showVehicleName: true });

      const vehicle = { vehicleData: { id: todo.vehicleId, name: "My Tractor" } } as unknown as TAccessibleVehicle;
      screen.queryClient.setQueryData(queryKeys.vehicles.all, [vehicle]);

      await expect.element(screen.getByText("My Tractor")).toBeVisible();
    });
  });
});
