import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { Todo } from "@repo/validation";
import { renderWithApp } from "@/test/renderWithApp.ts";
import { buildDueDate, buildDueOdometer, buildTodo } from "@/test/todo-factories.ts";
import { useModalStore } from "@/stores/modal.ts";
import { api } from "@/lib/api.ts";
import { formatDate } from "@/lib/utils/date.ts";
import TodoRow from "@/features/todos/components/TodoRow.vue";

// The row forks on viewport — a phone has no room for an inline disclosure, so it
// opens the detail dialog instead. Driving that off a real media query would make
// the test depend on the runner's window size; this makes the branch explicit.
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
  const todo = buildTodo(values);
  const screen = renderWithApp(TodoRow, { props: { todo, ...props } });
  return { screen, todo };
}

describe("TodoRow", () => {
  describe("rendering", () => {
    test("renders the title", async () => {
      const { screen } = renderRow({ title: "Change oil" });

      await expect.element(screen.getByText("Change oil")).toBeVisible();
    });

    test("keeps the description hidden until it is asked for", async () => {
      const { screen } = renderRow({ description: "synthetic 5w30" });

      await expect.element(screen.getByText("synthetic 5w30")).not.toBeInTheDocument();
    });

    test("labels the checkbox with the action it performs", async () => {
      const { screen } = renderRow({ title: "Change oil", isCompleted: false });

      await expect
        .element(screen.getByRole("checkbox", { name: "Mark Change oil as complete" }))
        .toBeVisible();
    });

    test("shows the vehicle name when the list spans several vehicles", async () => {
      const { screen } = renderRow({}, { vehicleName: "Land Cruiser" });

      await expect.element(screen.getByText("Land Cruiser")).toBeVisible();
    });

    test("omits the vehicle name on a single-vehicle list", async () => {
      const { screen } = renderRow();

      await expect.element(screen.getByText("Land Cruiser")).not.toBeInTheDocument();
    });
  });

  // The icon in front of each deadline is what tells a date from a distance, so the row
  // labels them for anyone who cannot see it — that label is what these assert on.
  describe("due signals", () => {
    test("renders the calendar deadline", async () => {
      const date = new Date("2026-03-15T10:00:00Z");
      const { screen } = renderRow({ dueDate: buildDueDate({ date }) });

      await expect.element(screen.getByLabelText(`Due ${formatDate(date)}`)).toBeVisible();
    });

    test("renders the odometer deadline when there is no calendar one", async () => {
      const { screen } = renderRow({
        dueOdometer: buildDueOdometer({ remaining: 500, unit: "km" }),
      });

      await expect.element(screen.getByLabelText("Due in 500 km")).toBeVisible();
    });

    test("shows both deadlines when a todo carries two", async () => {
      const date = new Date("2026-03-15T10:00:00Z");
      const { screen } = renderRow({
        dueDate: buildDueDate({ date }),
        dueOdometer: buildDueOdometer({ remaining: 500, unit: "km" }),
      });

      await expect.element(screen.getByLabelText(`Due ${formatDate(date)}`)).toBeVisible();
      await expect.element(screen.getByLabelText("Due in 500 km")).toBeVisible();
    });

    test("marks only the deadline that has actually passed", async () => {
      const date = new Date("2026-03-15T10:00:00Z");
      const { screen } = renderRow({
        dueDate: buildDueDate({ date, overdue: false }),
        dueOdometer: buildDueOdometer({ remaining: -100, overdue: true, unit: "km" }),
      });

      await expect
        .element(screen.getByLabelText(`Due ${formatDate(date)}`))
        .not.toHaveClass("text-error");
      await expect.element(screen.getByLabelText("Due 100 km ago")).toHaveClass("text-error");
    });

    test("renders no due signal when the todo has no deadline", async () => {
      const { screen } = renderRow();

      await expect.element(screen.getByLabelText(/^Due /)).not.toBeInTheDocument();
    });
  });

  describe("description disclosure (desktop)", () => {
    test("clicking the row reveals the description", async () => {
      const { screen } = renderRow({ description: "synthetic 5w30" });

      await screen.getByTestId("todoItem").click();

      await expect.element(screen.getByText("synthetic 5w30")).toBeVisible();
    });

    test("clicking again hides it", async () => {
      const { screen } = renderRow({ description: "synthetic 5w30" });

      await screen.getByTestId("todoItem").click();
      await expect.element(screen.getByText("synthetic 5w30")).toBeVisible();

      await screen.getByTestId("todoItem").click();
      await expect.element(screen.getByText("synthetic 5w30")).not.toBeInTheDocument();
    });

    test("the disclosure button reports its state to screen readers", async () => {
      const { screen } = renderRow({ description: "synthetic 5w30" });
      const toggle = screen.getByRole("button", { name: "Toggle description" });

      await expect.element(toggle).toHaveAttribute("aria-expanded", "false");

      await toggle.click();

      await expect.element(toggle).toHaveAttribute("aria-expanded", "true");
    });

    test("offers no disclosure when there is nothing to disclose", async () => {
      const { screen } = renderRow({ description: null });

      await expect
        .element(screen.getByRole("button", { name: "Toggle description" }))
        .not.toBeInTheDocument();
    });

    test("does not open the detail dialog", async () => {
      const { screen } = renderRow({ description: "synthetic 5w30" });

      await screen.getByTestId("todoItem").click();

      expect(useModalStore().onOpen).not.toHaveBeenCalled();
    });
  });

  describe("mobile", () => {
    beforeEach(() => {
      viewport.isMobile = true;
    });

    test("clicking the row opens the detail dialog instead of expanding", async () => {
      const { screen, todo } = renderRow({ description: "synthetic 5w30" });

      await screen.getByTestId("todoItem").click();

      expect(useModalStore().onOpen).toHaveBeenCalledWith("todoDetails", todo.id);
      await expect.element(screen.getByText("synthetic 5w30")).not.toBeInTheDocument();
    });

    test("hides the disclosure button — there is no room for it", async () => {
      const { screen } = renderRow({ description: "synthetic 5w30" });

      await expect
        .element(screen.getByRole("button", { name: "Toggle description" }))
        .not.toBeInTheDocument();
    });
  });

  describe("completion", () => {
    test("ticking the checkbox marks the todo complete", async () => {
      const patch = vi.spyOn(api, "patch").mockResolvedValue({ data: {} });
      const { screen, todo } = renderRow({ title: "Change oil" });

      await screen.getByRole("checkbox", { name: "Mark Change oil as complete" }).click();

      await vi.waitFor(() =>
        expect(patch).toHaveBeenCalledWith(`/todos/${todo.id}/toggle`, { complete: true }),
      );
    });

    test("ticking the checkbox does not also expand the row", async () => {
      vi.spyOn(api, "patch").mockResolvedValue({ data: {} });
      const { screen } = renderRow({ title: "Change oil", description: "synthetic 5w30" });

      await screen.getByRole("checkbox", { name: "Mark Change oil as complete" }).click();

      await expect.element(screen.getByText("synthetic 5w30")).not.toBeInTheDocument();
    });
  });
});
