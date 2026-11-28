import { afterEach, describe, expect, test, vi } from "vitest";
import { renderWithApp } from "@/test/renderWithApp.ts";
import { buildCompletedTodo, buildTodo } from "@/test/todo-factories.ts";
import { buildAccessibleVehicle } from "@/test/refill-factories.ts";
import { mockTodoApi } from "@/test/todo-api-mock.ts";
import { api } from "@/lib/api.ts";
import TodoSections from "@/features/todos/components/TodoSections.vue";

vi.mock("@/lib/composables/useMediaQuery.ts", async () => {
  const { ref } = await import("vue");
  return { useIsMobile: () => ref(false) };
});

afterEach(() => vi.restoreAllMocks());

function renderSections(props: Record<string, unknown> = {}) {
  return renderWithApp(TodoSections, { props: { searchQuery: "", ...props } });
}

describe("TodoSections", () => {
  describe("data states", () => {
    test("shows a spinner while the open todos load", async () => {
      // A GET that never settles keeps the query in its pending state.
      vi.spyOn(api, "get").mockReturnValue(new Promise(() => {}));
      const screen = renderSections();

      await expect.element(screen.getByRole("status", { name: "Loading" })).toBeVisible();
    });

    test("offers a retry when the open todos fail to load", async () => {
      // Only the active query fails: the two sections report independently, and
      // rejecting both would put two Retry buttons on the page.
      vi.spyOn(api, "get").mockImplementation((url: string) => {
        if (url === "/todos/active") return Promise.reject(new Error("Network Error"));
        return Promise.resolve({ data: { items: [], total: 0 } });
      });
      const screen = renderSections();

      await expect.element(screen.getByText("Unable to load open todos")).toBeVisible();
      await expect.element(screen.getByRole("button", { name: /retry/i })).toBeVisible();
    });

    test("renders the open todos under a count", async () => {
      mockTodoApi({
        active: [buildTodo({ title: "Change oil" }), buildTodo({ title: "Check brakes" })],
      });
      const screen = renderSections();

      await expect.element(screen.getByText("Change oil")).toBeVisible();
      await expect.element(screen.getByText("Check brakes")).toBeVisible();
      await expect.element(screen.getByRole("heading", { name: "Open 2" })).toBeVisible();
    });
  });

  describe("empty states", () => {
    test("invites a first todo when nothing has ever been logged", async () => {
      mockTodoApi();
      const screen = renderSections();

      await expect.element(screen.getByText("No todos yet")).toBeVisible();
    });

    test("says everything is done when only history remains", async () => {
      mockTodoApi({ completedRecent: [buildCompletedTodo({ title: "Replaced wipers" })] });
      const screen = renderSections();

      await expect.element(screen.getByText("Nothing open")).toBeVisible();
      await expect.element(screen.getByText("All 1 todos are done.")).toBeVisible();
    });

    test("clicking the empty state's action opens the new-todo route", async () => {
      mockTodoApi();
      const screen = renderSections();
      const push = vi.spyOn(screen.router, "push").mockResolvedValue(undefined);

      await screen.getByRole("button", { name: "New todo" }).click();

      expect(push).toHaveBeenCalledWith(expect.objectContaining({ name: "TodoNew" }));
    });
  });

  describe("completed section", () => {
    test("stays hidden while nothing has been completed", async () => {
      mockTodoApi({ active: [buildTodo({ title: "Change oil" })] });
      const screen = renderSections();

      await expect.element(screen.getByText("Change oil")).toBeVisible();
      await expect.element(screen.getByText(/^Completed/)).not.toBeInTheDocument();
    });

    test("shows the recent window alongside the open todos", async () => {
      mockTodoApi({
        active: [buildTodo({ title: "Change oil" })],
        completedRecent: [buildCompletedTodo({ title: "Replaced wipers" })],
      });
      const screen = renderSections();

      await expect.element(screen.getByRole("heading", { name: "Completed Last 3 months" })).toBeVisible();
      await expect.element(screen.getByText("Replaced wipers")).toBeVisible();
    });

    test("Show all reveals history older than the preview window", async () => {
      const recent = buildCompletedTodo({ title: "Replaced wipers" });
      mockTodoApi({
        active: [buildTodo({ title: "Change oil" })],
        completedRecent: [recent],
        completedAll: [recent, buildCompletedTodo({ title: "Old brake job" })],
      });
      const screen = renderSections();

      // The button advertises the full history count, not the preview length.
      await screen.getByRole("button", { name: "Show all 2" }).click();

      await expect.element(screen.getByRole("heading", { name: "Completed All" })).toBeVisible();
      await expect.element(screen.getByText("Old brake job")).toBeVisible();
      await expect.element(screen.getByText("Replaced wipers")).toBeVisible();
    });

    test("Show less collapses back to the preview", async () => {
      const recent = buildCompletedTodo({ title: "Replaced wipers" });
      mockTodoApi({
        active: [buildTodo({ title: "Change oil" })],
        completedRecent: [recent],
        completedAll: [recent, buildCompletedTodo({ title: "Old brake job" })],
      });
      const screen = renderSections();

      await screen.getByRole("button", { name: "Show all 2" }).click();
      await expect.element(screen.getByText("Old brake job")).toBeVisible();

      await screen.getByRole("button", { name: "Show less" }).click();

      await expect.element(screen.getByText("Old brake job")).not.toBeInTheDocument();
      await expect.element(screen.getByText("Replaced wipers")).toBeVisible();
    });

    test("explains an empty preview window without hiding the section", async () => {
      mockTodoApi({
        active: [buildTodo({ title: "Change oil" })],
        completedRecent: [],
        completedAll: [buildCompletedTodo({ title: "Old brake job" })],
      });
      const screen = renderSections();

      await expect
        .element(screen.getByText("Nothing completed in the last 3 months."))
        .toBeVisible();
      await expect.element(screen.getByRole("button", { name: "Show all 1" })).toBeVisible();
    });

    test("reports its own load failure without taking the open list down", async () => {
      vi.spyOn(api, "get").mockImplementation((url: string) => {
        if (url === "/todos/active") {
          return Promise.resolve({ data: [buildTodo({ title: "Change oil" })] });
        }
        return Promise.reject(new Error("Network Error"));
      });
      const screen = renderSections();

      await expect.element(screen.getByText("Unable to load completed.")).toBeVisible();
      await expect.element(screen.getByText("Change oil")).toBeVisible();
    });
  });

  describe("search", () => {
    test("narrows the open list", async () => {
      mockTodoApi({
        active: [
          buildTodo({ title: "Oil change", description: "synthetic 5w30" }),
          buildTodo({ title: "Rotate tires", description: "all four corners" }),
        ],
      });
      const screen = renderSections({ searchQuery: "oil" });

      await expect.element(screen.getByText("Oil change")).toBeVisible();
      await expect.element(screen.getByText("Rotate tires")).not.toBeInTheDocument();
    });

    test("narrows the completed list with the same query", async () => {
      mockTodoApi({
        active: [buildTodo({ title: "Oil change" })],
        completedRecent: [
          buildCompletedTodo({ title: "Replaced wipers" }),
          buildCompletedTodo({ title: "Old oil change" }),
        ],
      });
      const screen = renderSections({ searchQuery: "oil" });

      await expect.element(screen.getByText("Old oil change")).toBeVisible();
      await expect.element(screen.getByText("Replaced wipers")).not.toBeInTheDocument();
    });

    test("reports a query that matches nothing in either list", async () => {
      mockTodoApi({
        active: [buildTodo({ title: "Oil change" })],
        completedRecent: [buildCompletedTodo({ title: "Replaced wipers" })],
      });
      const screen = renderSections({ searchQuery: "brakes" });

      await expect.element(screen.getByText("No todos match 'brakes'")).toBeVisible();
    });

    test("does not report a miss while the completed list still matches", async () => {
      mockTodoApi({
        active: [buildTodo({ title: "Oil change" })],
        completedRecent: [buildCompletedTodo({ title: "Replaced wipers" })],
      });
      const screen = renderSections({ searchQuery: "wipers" });

      await expect.element(screen.getByText("Replaced wipers")).toBeVisible();
      await expect.element(screen.getByText(/^No todos match/)).not.toBeInTheDocument();
    });
  });

  describe("scoping", () => {
    test("keeps only the given vehicle's open todos", async () => {
      const vehicleId = crypto.randomUUID();
      mockTodoApi({
        active: [
          buildTodo({ title: "Change oil", vehicleId }),
          buildTodo({ title: "Rotate tires" }),
        ],
      });
      const screen = renderSections({ vehicleId });

      await expect.element(screen.getByText("Change oil")).toBeVisible();
      await expect.element(screen.getByText("Rotate tires")).not.toBeInTheDocument();
    });

    test("asks the server to scope the completed history", async () => {
      const vehicleId = crypto.randomUUID();
      const get = mockTodoApi();
      renderSections({ vehicleId });

      await vi.waitFor(() =>
        expect(get).toHaveBeenCalledWith("/todos/completed", {
          params: expect.objectContaining({ vehicleId }),
        }),
      );
    });

    test("names each row's vehicle when the list spans several", async () => {
      const vehicle = buildAccessibleVehicle({ name: "Land Cruiser" });
      mockTodoApi({ active: [buildTodo({ title: "Change oil", vehicleId: vehicle.id })] });
      const screen = renderSections({ showVehicle: true });
      screen.queryClient.setQueryData(["vehicles"], [vehicle]);

      await expect.element(screen.getByText("Land Cruiser")).toBeVisible();
    });
  });
});
