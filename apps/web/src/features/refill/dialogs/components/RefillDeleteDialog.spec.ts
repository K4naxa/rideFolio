import { afterEach, describe, test, vi } from "vitest";
import type { TRefillForClient } from "@repo/validation";
import { buildConversionResult, buildImageAsset } from "../../../../../tests/helpers/utils.ts";
import { renderWithApp } from "@/test/renderWithApp.ts";
import RefillDeleteDialog from "@/features/refill/dialogs/components/RefillDeleteDialog.vue";
import { api } from "@/lib/api.ts";
import { formatDateTime, formatNumber } from "@/lib/utils.ts";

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

function buildClientRefill(values?: Partial<TRefillForClient>): TRefillForClient {
  return {
    id: values?.id ?? crypto.randomUUID(),
    vehicleId: values?.vehicleId ?? crypto.randomUUID(),
    date: values?.date ?? new Date(),
    odometer: values?.odometer ?? buildConversionResult(),
    fuelVolume: values?.fuelVolume ?? buildConversionResult(),
    pricePerUnit: values?.pricePerUnit ?? 0,
    costTotal: values?.costTotal ?? 0,
    notes: values?.notes ?? "",
    fullRefill: values?.fullRefill ?? false,
    skippedRefill: values?.skippedRefill ?? false,
    consumption: values?.consumption ?? buildConversionResult(),
    creator: values?.creator ?? {
      id: crypto.randomUUID(),
      name: "",
      image: buildImageAsset(),
    },
  };
}

function renderDialog(values?: Partial<TRefillForClient>, extraProps: Record<string, unknown> = {}) {
  const refill = buildClientRefill(values);
  const screen = renderWithApp(RefillDeleteDialog, { props: { refill, open: true, ...extraProps } });
  return { screen, refill };
}

describe("RefillDeleteDialog", () => {
  describe("Rendering", () => {
    test("renders the refills datetime and odometer", async () => {
      const date = new Date();
      const odometer = 20000;
      const { screen } = renderDialog({ date, odometer: { value: odometer } });

      await expect.element(screen.getByText(formatDateTime(date))).toBeVisible();
      await expect.element(screen.getByText(formatNumber(odometer))).toBeVisible();
    });

    test("renders the action buttons", async () => {
      const { screen } = renderDialog();
      await expect.element(screen.getByRole("button", { name: "Delete" })).toBeVisible();
      await expect.element(screen.getByRole("button", { name: "Cancel" })).toBeVisible();
    });

    test('renders the "are you sure" message', async () => {
      const { screen } = renderDialog();
      await expect.element(screen.getByText("Are you sure you want to delete this refill?")).toBeVisible();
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

    test("clicking the cancel button closes the dialog", async () => {
      const { screen } = renderDialog();
      await screen.getByRole("button", { name: "Cancel" }).click();
      await expect.element(screen.getByTestId("refill-delete-dialog")).not.toBeInTheDocument();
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
      // 1. Force the API call to fail
      vi.spyOn(api, "delete").mockRejectedValue(new Error("Network Error"));

      const { screen } = renderDialog();
      await screen.getByRole("button", { name: "Delete" }).click();

      // 2. Assert the dialog is still visible (it shouldn't close on error)
      await expect.element(screen.getByTestId("refill-delete-dialog")).toBeVisible();

      // Note: If you have a way to mock/spy on your `useToast` composable,
      // you should also assert that the error toast was triggered here!
      await vi.waitFor(() =>
        expect(mockToastAdd).toHaveBeenCalledWith(
          expect.objectContaining({
            title: "Error deleting the refill",
            description: "Something went wrong. Please try again later.",
            color: "error",
          }),
        ),
      );
    });
  });
});
