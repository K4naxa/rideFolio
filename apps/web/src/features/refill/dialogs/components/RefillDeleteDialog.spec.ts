import { afterEach, describe, expect, test, vi } from "vitest";
import type { Refill } from "@repo/validation";
import { renderWithApp } from "@/test/renderWithApp.ts";
import { buildClientRefill } from "@/test/refill-factories.ts";
import RefillDeleteDialog from "@/features/refill/dialogs/components/RefillDeleteDialog.vue";
import { api } from "@/lib/api.ts";
import { formatNumber } from "@/lib/utils.ts";
import { formatDateTime } from "@/lib/utils/date.ts";

import { buildConversionResult } from "../../../../../tests/helpers/utils.ts";

afterEach(() => {
  vi.restoreAllMocks();
});

const { mockToastAdd } = vi.hoisted(() => {
  return { mockToastAdd: vi.fn() };
});

vi.mock("@nuxt/ui/composables", () => ({
  useToast: () => ({
    add: mockToastAdd,
  }),
}));

function renderDialog(values?: Partial<Refill>, extraProps: Record<string, unknown> = {}) {
  const refill = buildClientRefill(values);
  const screen = renderWithApp(RefillDeleteDialog, {
    props: { refill, open: true, ...extraProps },
  });
  return { screen, refill };
}

describe("RefillDeleteDialog", () => {
  describe("Rendering", () => {
    test("renders the refills datetime and odometer", async () => {
      const date = new Date();
      const odometer = buildConversionResult({ value: 20000 });
      const { screen } = renderDialog({ date, odometer });

      await expect.element(screen.getByText(formatDateTime(date))).toBeVisible();
      await expect.element(screen.getByText(formatNumber(odometer.value!))).toBeVisible();
    });

    test("renders the action buttons", async () => {
      const { screen } = renderDialog();
      await expect.element(screen.getByRole("button", { name: "Delete" })).toBeVisible();
      await expect.element(screen.getByRole("button", { name: "Cancel" })).toBeVisible();
    });

    test('renders the "are you sure" message', async () => {
      const { screen } = renderDialog();
      await expect
        .element(screen.getByText("Are you sure you want to delete this refill?"))
        .toBeVisible();
    });
    test("hides volume and odometer context if values are missing", async () => {
      // Render with null volume and null odometer
      const { screen } = renderDialog({
        fuelVolume: { value: null, unit: "L" },
        odometer: { value: null, unit: "km" },
      });

      // Verify the labels don't exist in the DOM
      await expect.element(screen.getByText("Amount:")).not.toBeInTheDocument();
      await expect.element(screen.getByText("Odometer:")).not.toBeInTheDocument();
    });
  });

  describe("Interactions", () => {
    test("clicking the delete button calls the deleteRefill function", async () => {
      const path = vi.spyOn(api, "delete").mockResolvedValue({ status: 200 });
      const { screen, refill } = renderDialog();
      await screen.getByRole("button", { name: "Delete" }).click();
      await vi.waitFor(() => expect(path).toHaveBeenCalledWith(`/refills/${refill.id}`));
    });

    test("deleting refill closes the dialog", async () => {
      const path = vi.spyOn(api, "delete").mockResolvedValue({ status: 200 });
      const { screen, refill } = renderDialog();
      await screen.getByRole("button", { name: "Delete" }).click();
      await vi.waitFor(() => expect(path).toHaveBeenCalledWith(`/refills/${refill.id}`));
      await expect.element(screen.getByTestId("refill-delete-dialog")).not.toBeInTheDocument();
    });

    test("clicking the cancel button closes the dialog without deleting anything", async () => {
      const del = vi.spyOn(api, "delete");
      const { screen } = renderDialog();
      await screen.getByRole("button", { name: "Cancel" }).click();
      await expect.element(screen.getByTestId("refill-delete-dialog")).not.toBeInTheDocument();
      expect(del).not.toHaveBeenCalled();
    });

    test("shows a success toast after the refill is deleted", async () => {
      vi.spyOn(api, "delete").mockResolvedValue({ status: 200 });
      const { screen } = renderDialog();

      await screen.getByRole("button", { name: "Delete" }).click();

      await vi.waitFor(() =>
        expect(mockToastAdd).toHaveBeenCalledWith(
          expect.objectContaining({ title: "Refill deleted successfully", color: "success" }),
        ),
      );
    });

    test("emits 'deleted' event when refill is successfully removed", async () => {
      vi.spyOn(api, "delete").mockResolvedValue({ status: 200 });

      // Spy on the emitted event
      const onDeletedSpy = vi.fn();
      const { screen } = renderDialog({}, { onDeleted: onDeletedSpy });

      await screen.getByRole("button", { name: "Delete" }).click();

      // Wait for the async operation to complete
      await vi.waitFor(() => expect(onDeletedSpy).toHaveBeenCalledOnce());
    });
  });

  describe("Errors", () => {
    test("shows an error and keeps dialog open if deletion fails", async () => {
      vi.spyOn(api, "delete").mockRejectedValue(new Error("Network Error"));
      const onDeletedSpy = vi.fn();

      const { screen } = renderDialog({}, { onDeleted: onDeletedSpy });
      await screen.getByRole("button", { name: "Delete" }).click();

      await vi.waitFor(() =>
        expect(mockToastAdd).toHaveBeenCalledWith(
          expect.objectContaining({
            title: "Error deleting the refill",
            description: "Something went wrong. Please try again later.",
            color: "error",
          }),
        ),
      );

      // The dialog must stay open and the parent must not be told anything was deleted
      await expect.element(screen.getByTestId("refill-delete-dialog")).toBeVisible();
      expect(onDeletedSpy).not.toHaveBeenCalled();
    });
  });
});
