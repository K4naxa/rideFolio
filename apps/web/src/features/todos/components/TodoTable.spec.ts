import { afterEach, describe, expect, test, vi } from "vitest";
import type { Todo } from "@repo/validation";
import { renderWithApp } from "@/test/renderWithApp.ts";
import { buildCompletedTodo, buildTodo } from "@/test/todo-factories.ts";
import { buildAccessibleVehicle } from "@/test/refill-factories.ts";
import TodoTable from "@/features/todos/components/TodoTable.vue";

// The open row hides its disclosure on small screens; pin the query so the
// variant assertions below are about the variant, not the runner's window.
vi.mock("@/lib/composables/useMediaQuery.ts", async () => {
  const { ref } = await import("vue");
  return { useIsMobile: () => ref(false) };
});

afterEach(() => vi.restoreAllMocks());

function renderTable(todos: Todo[], props: Record<string, unknown> = {}) {
  return renderWithApp(TodoTable, { props: { todos, ...props } });
}

describe("TodoTable", () => {
  test("renders one row per todo", async () => {
    const screen = renderTable([
      buildTodo({ title: "Change oil" }),
      buildTodo({ title: "Rotate tires" }),
    ]);

    await expect.element(screen.getByText("Change oil")).toBeVisible();
    await expect.element(screen.getByText("Rotate tires")).toBeVisible();
    expect(await screen.getByTestId("todoItem").all()).toHaveLength(2);
  });

  test("renders nothing for an empty list", async () => {
    const screen = renderTable([]);

    expect(await screen.getByTestId("todoItem").all()).toHaveLength(0);
  });

  describe("variant", () => {
    test("defaults to open rows", async () => {
      const screen = renderTable([buildTodo({ description: "synthetic 5w30" })]);

      await expect
        .element(screen.getByRole("button", { name: "Toggle description" }))
        .toBeVisible();
    });

    test("completed renders the done row instead", async () => {
      const screen = renderTable([buildCompletedTodo({ title: "Replaced wipers" })], {
        variant: "completed",
      });

      await expect.element(screen.getByText("Replaced wipers")).toHaveClass("line-through");
      await expect
        .element(screen.getByRole("button", { name: "Toggle description" }))
        .not.toBeInTheDocument();
    });

    test("open rows are not struck through", async () => {
      const screen = renderTable([buildTodo({ title: "Change oil" })], { variant: "open" });

      await expect.element(screen.getByText("Change oil")).not.toHaveClass("line-through");
    });
  });

  describe("vehicle names", () => {
    const vehicle = buildAccessibleVehicle({ name: "Land Cruiser" });

    test("resolves the name onto each row when asked", async () => {
      const screen = renderTable([buildTodo({ vehicleId: vehicle.id })], { showVehicle: true });
      screen.queryClient.setQueryData(["vehicles"], [vehicle]);

      await expect.element(screen.getByText("Land Cruiser")).toBeVisible();
    });

    test("resolves names for completed rows too", async () => {
      const screen = renderTable([buildCompletedTodo({ vehicleId: vehicle.id })], {
        variant: "completed",
        showVehicle: true,
      });
      screen.queryClient.setQueryData(["vehicles"], [vehicle]);

      await expect.element(screen.getByText("Land Cruiser")).toBeVisible();
    });

    test("stays quiet when the list is scoped to one vehicle", async () => {
      const screen = renderTable([buildTodo({ vehicleId: vehicle.id })]);
      screen.queryClient.setQueryData(["vehicles"], [vehicle]);

      await expect.element(screen.getByText("Land Cruiser")).not.toBeInTheDocument();
    });

    // The vehicles list can still be in flight, or the todo can outlive its vehicle.
    test("renders the row anyway when the vehicle is unknown", async () => {
      const screen = renderTable([buildTodo({ title: "Change oil" })], { showVehicle: true });

      await expect.element(screen.getByText("Change oil")).toBeVisible();
    });
  });
});
