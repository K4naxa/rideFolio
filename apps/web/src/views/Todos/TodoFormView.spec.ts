import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import type { Todo, Vehicle } from "@repo/validation";
import { renderWithApp } from "@/test/renderWithApp.ts";
import { vehicleSelect } from "@/test/vehicleSelect.ts";
import { buildAccessibleVehicle } from "@/test/refill-factories.ts";
import { buildTodo } from "@/test/todo-factories.ts";
import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/queries/queryKeys.ts";
import TodoFormView from "@/views/Todos/TodoFormView.vue";

// The form and its mutations both report through toasts, which need UApp's toaster
// mounted; renderWithApp has none, so read them off the composable instead.
const { toastAdd } = vi.hoisted(() => ({ toastAdd: vi.fn() }));
vi.mock("@nuxt/ui/composables", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useToast: () => ({ add: toastAdd }),
}));

// Vitest's browser viewport defaults to a phone (414px), which would put `useIsMobile`
// into its drawer branch. Ask for a desktop window so VehicleSelect renders the dropdown.
beforeEach(async () => {
  await page.viewport(1280, 900);
});

afterEach(() => {
  vi.restoreAllMocks();
  toastAdd.mockReset();
});

function renderForm(props: Record<string, unknown> = {}, vehicles: Vehicle[] = [buildAccessibleVehicle()]) {
  const screen = renderWithApp(TodoFormView, { props });
  screen.queryClient.setQueryData(queryKeys.vehicles.all, vehicles);
  return { screen, vehicles };
}

/**
 * Seeds the cache `useTodoById` reads from — the real query resolves against it.
 * The to-do sits on the first vehicle: `todoSchema` wants a real cuid2 vehicle id,
 * so the factory's random UUID would fail validation and block every save.
 */
function renderEditForm(values: Partial<Todo> = {}, vehicles: Vehicle[] = [buildAccessibleVehicle()]) {
  const todo = buildTodo({ vehicleId: vehicles[0]!.id, ...values });
  const { screen } = renderForm({ id: todo.id }, vehicles);
  screen.queryClient.setQueryData(queryKeys.todos.byId(todo.id), todo);
  return { screen, todo };
}

const submitButton = (
  screen: ReturnType<typeof renderForm>["screen"],
  label: "Create to-do" | "Save to-do" = "Create to-do",
) => screen.getByRole("button", { name: label });

describe("TodoFormView", () => {
  describe("rendering", () => {
    test("renders every field of the to-do form", async () => {
      const { screen } = renderForm();

      await expect.element(screen.getByText("Vehicle", { exact: true })).toBeVisible();
      await expect.element(screen.getByRole("textbox", { name: "Title" })).toBeVisible();
      await expect.element(screen.getByRole("textbox", { name: "Description" })).toBeVisible();
      await expect.element(screen.getByText("Due date", { exact: true })).toBeVisible();
      await expect.element(screen.getByText("Due odometer", { exact: true })).toBeVisible();
    });

    test("titles the dialog for a new to-do", async () => {
      const { screen } = renderForm();

      await expect.element(screen.getByText("New to-do")).toBeVisible();
      await expect.element(submitButton(screen, "Create to-do")).toBeVisible();
    });

    test("titles the dialog for an edit", async () => {
      const { screen } = renderEditForm();

      await expect.element(screen.getByText("Edit to-do")).toBeVisible();
      await expect.element(submitButton(screen, "Save to-do")).toBeVisible();
    });

    test("prefills the fields from the to-do being edited", async () => {
      const vehicle = buildAccessibleVehicle();
      const { screen } = renderEditForm({ title: "Rotate tyres", description: "Front to back" }, [vehicle]);

      await expect.element(screen.getByRole("textbox", { name: "Title" })).toHaveValue("Rotate tyres");
      await expect.element(screen.getByRole("textbox", { name: "Description" })).toHaveValue("Front to back");
      await expect.element(vehicleSelect.trigger(vehicle.name)).toBeVisible();
    });
  });

  describe("submitting", () => {
    test("posts a new to-do with the entered fields", async () => {
      const post = vi.spyOn(api, "post").mockResolvedValue({ data: buildTodo() });
      const vehicle = buildAccessibleVehicle();
      const { screen } = renderForm({}, [vehicle]);

      await vehicleSelect.select();
      await screen.getByRole("textbox", { name: "Title" }).fill("Rotate tyres");
      await screen.getByRole("textbox", { name: "Description" }).fill("Front to back");
      await submitButton(screen).click();

      await vi.waitFor(() =>
        expect(post).toHaveBeenCalledWith(
          "/todos",
          expect.objectContaining({ vehicleId: vehicle.id, title: "Rotate tyres", description: "Front to back" }),
        ),
      );
    });

    test("puts the edited to-do to its own endpoint instead of creating a new one", async () => {
      const { screen, todo } = renderEditForm();
      const put = vi.spyOn(api, "put").mockResolvedValue({ data: todo });
      const post = vi.spyOn(api, "post");

      await screen.getByRole("textbox", { name: "Title" }).fill("Updated title");
      await submitButton(screen, "Save to-do").click();

      await vi.waitFor(() =>
        expect(put).toHaveBeenCalledWith(
          `/todos/${todo.id}`,
          expect.objectContaining({ vehicleId: todo.vehicleId, title: "Updated title" }),
        ),
      );
      expect(post).not.toHaveBeenCalled();
    });

    test("confirms and leaves the form once the to-do is created", async () => {
      vi.spyOn(api, "post").mockResolvedValue({ data: buildTodo() });
      const { screen } = renderForm();
      const replace = vi.spyOn(screen.router, "replace");
      const back = vi.spyOn(screen.router, "back");

      await vehicleSelect.select();
      await screen.getByRole("textbox", { name: "Title" }).fill("Rotate tyres");
      await submitButton(screen).click();

      // `close()` from the overlay module either pops history or replaces to the dashboard.
      await vi.waitFor(() => expect(replace.mock.calls.length + back.mock.calls.length).toBeGreaterThan(0));
      expect(toastAdd).toHaveBeenCalledWith(expect.objectContaining({ title: "Todo created successfully" }));
    });

    test("confirms and leaves the form once the edit is saved", async () => {
      const { screen, todo } = renderEditForm();
      vi.spyOn(api, "put").mockResolvedValue({ data: todo });
      const replace = vi.spyOn(screen.router, "replace");
      const back = vi.spyOn(screen.router, "back");

      await submitButton(screen, "Save to-do").click();

      await vi.waitFor(() => expect(replace.mock.calls.length + back.mock.calls.length).toBeGreaterThan(0));
      expect(toastAdd).toHaveBeenCalledWith(expect.objectContaining({ title: "Todo updated successfully" }));
    });

    test("blocks the submit and reports the missing fields when the form is empty", async () => {
      const post = vi.spyOn(api, "post");
      const { screen } = renderForm();

      await submitButton(screen).click();

      await vehicleSelect.expectError();
      await expect.element(screen.getByText("Required", { exact: true })).toBeVisible();
      expect(post).not.toHaveBeenCalled();
    });

    // A to-do stays on the vehicle it was logged against, like refills and services.
    test("locks the vehicle selector while editing", async () => {
      const vehicle = buildAccessibleVehicle({ name: "Old Tractor" });
      renderEditForm({}, [vehicle]);

      await expect.element(vehicleSelect.trigger("Old Tractor")).toBeDisabled();
    });
  });

  describe("server errors", () => {
    test("reports a failed create and keeps the form open", async () => {
      vi.spyOn(api, "post").mockRejectedValue(new Error("Network Error"));
      vi.spyOn(console, "error").mockImplementation(() => {});
      const { screen } = renderForm();
      const replace = vi.spyOn(screen.router, "replace");
      const back = vi.spyOn(screen.router, "back");

      await vehicleSelect.select();
      await screen.getByRole("textbox", { name: "Title" }).fill("Rotate tyres");
      await submitButton(screen).click();

      await vi.waitFor(() =>
        expect(toastAdd).toHaveBeenCalledWith(
          expect.objectContaining({ title: "Error creating todo", color: "error" }),
        ),
      );
      expect(replace).not.toHaveBeenCalled();
      expect(back).not.toHaveBeenCalled();
      await expect.element(screen.getByRole("textbox", { name: "Title" })).toHaveValue("Rotate tyres");
    });

    test("reports a failed edit and keeps the form open", async () => {
      const { screen } = renderEditForm();
      vi.spyOn(api, "put").mockRejectedValue(new Error("Network Error"));
      vi.spyOn(console, "error").mockImplementation(() => {});
      const replace = vi.spyOn(screen.router, "replace");
      const back = vi.spyOn(screen.router, "back");

      await submitButton(screen, "Save to-do").click();

      await vi.waitFor(() =>
        expect(toastAdd).toHaveBeenCalledWith(
          expect.objectContaining({ title: "Error updating todo", color: "error" }),
        ),
      );
      expect(replace).not.toHaveBeenCalled();
      expect(back).not.toHaveBeenCalled();
    });
  });
});
