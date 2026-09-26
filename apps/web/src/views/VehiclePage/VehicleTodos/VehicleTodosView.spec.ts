import { afterEach, describe, expect, test, vi } from "vitest";
import { renderWithApp } from "@/test/renderWithApp";
import { buildTodo } from "@/test/todo-factories.ts";
import { mockTodoApi } from "@/test/todo-api-mock.ts";
import VehicleTodosView from "./VehicleTodosView.vue";

/**
 * Page-level wiring only. The open/completed sections are a shared component
 * with their own suite (TodoSections.spec.ts) — every data state, empty state
 * and the completed history toggle are proven there, against the component that
 * owns them. What is left for this page to get wrong is the three seams below:
 * mounting the sections, scoping them to the route's vehicle, and feeding them
 * its search box.
 */

// The page reads the vehicle off the route; renderWithApp's router has no
// `:vehicleId` to read. Only the id matters here, not how it was resolved.
const VEHICLE_ID = "vehicle-in-the-route";
vi.mock("@/lib/composables/useCurrentVehicle", async () => {
  const { computed } = await import("vue");
  return {
    useCurrentVehicle: () => ({
      currentVehicleId: computed(() => VEHICLE_ID),
      currentVehicle: computed(() => undefined),
      isOwner: computed(() => false),
    }),
  };
});

afterEach(() => vi.restoreAllMocks());

function renderView() {
  return renderWithApp(VehicleTodosView);
}

describe("VehicleTodosView", () => {
  test("mounts the todo sections", async () => {
    mockTodoApi({ active: [buildTodo({ title: "Change oil", vehicleId: VEHICLE_ID })] });
    const screen = renderView();

    await expect.element(screen.getByText("Change oil")).toBeVisible();
  });

  // Two halves, because the two lists are scoped differently: the open list is
  // one cache entry for every vehicle and filters client-side, while the
  // unbounded completed history is filtered by the server.
  test("scopes the open list to the vehicle in the route", async () => {
    mockTodoApi({
      active: [
        buildTodo({ title: "Change oil", vehicleId: VEHICLE_ID }),
        buildTodo({ title: "Someone else's brakes" }),
      ],
    });
    const screen = renderView();

    await expect.element(screen.getByText("Change oil")).toBeVisible();
    await expect.element(screen.getByText("Someone else's brakes")).not.toBeInTheDocument();
  });

  test("scopes the completed history to the vehicle in the route", async () => {
    const get = mockTodoApi();
    renderView();

    await vi.waitFor(() =>
      expect(get).toHaveBeenCalledWith("/todos/completed", {
        params: expect.objectContaining({ vehicleId: VEHICLE_ID }),
      }),
    );
  });

  test("feeds its search box through to the sections", async () => {
    mockTodoApi({
      active: [
        buildTodo({ title: "Oil change", vehicleId: VEHICLE_ID }),
        buildTodo({ title: "Rotate tires", vehicleId: VEHICLE_ID }),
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

  test("its toolbar action opens the new-todo route", async () => {
    mockTodoApi({ active: [buildTodo({ title: "Change oil", vehicleId: VEHICLE_ID })] });
    const screen = renderView();
    const push = vi.spyOn(screen.router, "push").mockResolvedValue(undefined);

    await screen.getByRole("button", { name: /create todo/i }).click();

    // Nothing rides along: the form recovers this vehicle from the page it was
    // opened over, via `backgroundRoute`. See `useRouteParam`.
    expect(push).toHaveBeenCalledWith({ name: "TodoNew" });
  });
});
