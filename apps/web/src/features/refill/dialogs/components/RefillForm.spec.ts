import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { type Component, defineComponent, h, ref } from "vue";
import type { Vehicle } from "@repo/validation";
import { renderWithApp } from "@/test/renderWithApp.ts";
import { buildAccessibleVehicle, buildClientRefill } from "@/test/refill-factories.ts";
import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/queries/queryKeys.ts";
import { useRefillPreferencesStore } from "@/features/refill/stores/refillPreferences.ts";
import RefillForm from "@/features/refill/dialogs/components/RefillForm.vue";

// Vitest's browser viewport defaults to a phone (414px), which would put `useIsMobile`
// into its drawer branch. Ask for a desktop window so VehicleSelect renders the dropdown.
beforeEach(async () => {
  await page.viewport(1280, 900);
});

afterEach(() => vi.restoreAllMocks());

/**
 * RefillForm has no visible submit button of its own — the real parent (RefillModal)
 * drives it through the exposed `submit()`. The harness does exactly that, so the tests
 * go through the same path the app does. Attrs (props + `onSuccess`) pass straight through.
 */
const FormHarness = defineComponent({
  inheritAttrs: false,
  setup(_props, { attrs }) {
    const form = ref<InstanceType<typeof RefillForm> | null>(null);
    return () => [
      h(RefillForm as Component, { ...attrs, ref: form }),
      h("button", { type: "button", onClick: () => form.value?.submit() }, "Submit refill"),
    ];
  },
});

/**
 * Renders the form, then seeds the vehicle list the real `useVehicles` reads from —
 * same trick as TodoItem.spec: no composable is mocked, only the cache is filled.
 */
function renderForm(
  props: Record<string, unknown> = {},
  vehicles: Vehicle[] = [buildAccessibleVehicle()],
) {
  const screen = renderWithApp(FormHarness, { props: { mode: "create", ...props } });
  screen.queryClient.setQueryData(queryKeys.vehicles.all, vehicles);
  return { screen, vehicles };
}

const selectVehicle = async (
  screen: ReturnType<typeof renderForm>["screen"],
  name = "Test Car",
) => {
  await screen.getByRole("button", { name: "Select a vehicle" }).click();
  await screen.getByText(name).click();
};

describe("RefillForm", () => {
  describe("rendering", () => {
    test("renders every field of the refill form", async () => {
      const { screen } = renderForm();

      // Exact, or "Vehicle" also matches the "Select a vehicle" placeholder.
      await expect.element(screen.getByText("Vehicle", { exact: true })).toBeVisible();
      await expect.element(screen.getByText("Date", { exact: true })).toBeVisible();
      await expect.element(screen.getByText("Odometer", { exact: true })).toBeVisible();
      await expect.element(screen.getByRole("textbox", { name: "Amount" })).toBeVisible();
      await expect.element(screen.getByRole("textbox", { name: "Unit price" })).toBeVisible();
      await expect.element(screen.getByRole("textbox", { name: "Total cost" })).toBeVisible();
      await expect.element(screen.getByRole("textbox", { name: "Notes" })).toBeVisible();
    });

    test("defaults a new refill to a full refill that did not miss the previous one", async () => {
      const { screen } = renderForm();

      await expect
        .element(screen.getByRole("tab", { name: "Full" }))
        .toHaveAttribute("aria-selected", "true");
      await expect
        .element(screen.getByRole("tab", { name: "No" }))
        .toHaveAttribute("aria-selected", "true");
    });

    test("prefills the fields from the refill being edited", async () => {
      const initialRefill = buildClientRefill({
        odometer: { value: 12_345, unit: "km" },
        fuelVolume: { value: 45.5, unit: "L" },
        pricePerUnit: 1.85,
        costTotal: 84.18,
        notes: "Shell V-Power",
        fullRefill: false,
      });
      const { screen } = renderForm({ mode: "edit", initialRefill });

      await expect.element(screen.getByRole("textbox", { name: "Odometer" })).toHaveValue("12345");
      await expect.element(screen.getByRole("textbox", { name: "Amount" })).toHaveValue("45.5");
      await expect.element(screen.getByRole("textbox", { name: "Unit price" })).toHaveValue("1.85");
      await expect
        .element(screen.getByRole("textbox", { name: "Total cost" }))
        .toHaveValue("84.18");
      await expect
        .element(screen.getByRole("textbox", { name: "Notes" }))
        .toHaveValue("Shell V-Power");
      await expect
        .element(screen.getByRole("tab", { name: "Partial" }))
        .toHaveAttribute("aria-selected", "true");
    });

    test("locks the vehicle while editing — a refill cannot be moved to another vehicle", async () => {
      const vehicle = buildAccessibleVehicle({ name: "Old Tractor" });
      const initialRefill = buildClientRefill({ vehicleId: vehicle.id });
      const { screen } = renderForm({ mode: "edit", initialRefill }, [vehicle]);

      await expect.element(screen.getByRole("button", { name: "Old Tractor" })).toBeDisabled();
    });
  });

  describe("odometer input mode", () => {
    test("asks for a trip value instead of an odometer reading in trip mode", async () => {
      const { screen } = renderForm();
      useRefillPreferencesStore().odometerInputMode = "trip";

      await expect.element(screen.getByRole("textbox", { name: "Trip odometer" })).toBeVisible();
      await expect.element(screen.getByPlaceholder("Trip value")).toBeVisible();
    });

    test("derives the odometer reading from the trip value and the vehicle's last refill", async () => {
      const vehicle = buildAccessibleVehicle({ lastRefillOdometer: 10_000 });
      const { screen } = renderForm({}, [vehicle]);
      useRefillPreferencesStore().odometerInputMode = "trip";

      await selectVehicle(screen);
      await screen.getByPlaceholder("Trip value").fill("250");

      // The hint spells out the odometer reading the trip resolves to: 10 000 + 250.
      await expect.element(screen.getByText("10,250 km")).toBeVisible();
    });

    test("spells out how far the odometer reading sits from the last refill", async () => {
      const vehicle = buildAccessibleVehicle({ lastRefillOdometer: 10_000 });
      const { screen } = renderForm({}, [vehicle]);

      await selectVehicle(screen);
      await screen.getByRole("textbox", { name: "Odometer" }).fill("10450");

      // The period length is what makes an implausible entry visible.
      await expect.element(screen.getByText("+450 km")).toBeVisible();
    });

    test("shows the distance as negative when the reading did not pass the last refill", async () => {
      const vehicle = buildAccessibleVehicle({ lastRefillOdometer: 10_000 });
      const { screen } = renderForm({}, [vehicle]);

      await selectVehicle(screen);
      await screen.getByRole("textbox", { name: "Odometer" }).fill("9880");

      await expect.element(screen.getByText("-120 km")).toBeVisible();
    });

    test("keeps an edited refill on the odometer input, even when trip is the saved preference", async () => {
      const initialRefill = buildClientRefill();
      const { screen } = renderForm({ mode: "edit", initialRefill });
      useRefillPreferencesStore().odometerInputMode = "trip";

      await expect.element(screen.getByRole("textbox", { name: "Odometer" })).toBeVisible();
      await expect.element(screen.getByPlaceholder("Trip value")).not.toBeInTheDocument();
    });
  });

  describe("cost calculations", () => {
    test("multiplies amount by unit price into the total cost", async () => {
      const { screen } = renderForm();

      await screen.getByRole("textbox", { name: "Amount" }).fill("40");
      await screen.getByRole("textbox", { name: "Unit price" }).fill("1.85");

      await expect.element(screen.getByRole("textbox", { name: "Total cost" })).toHaveValue("74");
    });

    test("divides the total cost by the amount into the unit price", async () => {
      const { screen } = renderForm();

      await screen.getByRole("textbox", { name: "Amount" }).fill("40");
      await screen.getByRole("textbox", { name: "Total cost" }).fill("100");

      await expect.element(screen.getByRole("textbox", { name: "Unit price" })).toHaveValue("2.5");
    });

    // Finland writes decimals with a comma, and that is what the phone keypad offers.
    test("reads a comma as the decimal separator, and leaves it on screen as typed", async () => {
      const { screen } = renderForm();

      await screen.getByRole("textbox", { name: "Amount" }).fill("40");
      await screen.getByRole("textbox", { name: "Unit price" }).fill("1,85");

      await expect.element(screen.getByRole("textbox", { name: "Unit price" })).toHaveValue("1,85");
      await expect.element(screen.getByRole("textbox", { name: "Total cost" })).toHaveValue("74");
    });
  });

  // A field bound straight to the parsed number cannot be typed through: the separator
  // and any trailing zero get parsed away and written back over the keystroke.
  describe("half-typed values", () => {
    test("keeps a dangling separator on screen so a decimal can be typed through", async () => {
      const { screen } = renderForm();
      const amount = screen.getByRole("textbox", { name: "Amount" });

      await amount.fill("12,");
      await expect.element(amount).toHaveValue("12,");

      await amount.fill("12,5");
      await expect.element(amount).toHaveValue("12,5");
    });

    test("keeps a trailing zero on screen instead of collapsing it", async () => {
      const { screen } = renderForm();

      await screen.getByRole("textbox", { name: "Unit price" }).fill("1,50");

      await expect.element(screen.getByRole("textbox", { name: "Unit price" })).toHaveValue("1,50");
    });

    test("drops letters and a second separator rather than letting them reach the form", async () => {
      const { screen } = renderForm();
      const amount = screen.getByRole("textbox", { name: "Amount" });

      await amount.fill("4a0,5,5");

      await expect.element(amount).toHaveValue("40,55");
    });
  });

  describe("submitting", () => {
    test("posts a new refill and emits the created refill", async () => {
      const created = buildClientRefill();
      const post = vi.spyOn(api, "post").mockResolvedValue({ data: created });
      const onSuccess = vi.fn();

      const vehicle = buildAccessibleVehicle();
      const { screen } = renderForm({ onSuccess }, [vehicle]);

      await selectVehicle(screen);
      await screen.getByRole("textbox", { name: "Odometer" }).fill("12500");
      await screen.getByRole("textbox", { name: "Amount" }).fill("40");
      await screen.getByRole("button", { name: "Submit refill" }).click();

      await vi.waitFor(() =>
        expect(post).toHaveBeenCalledWith(
          "/refills",
          expect.objectContaining({
            vehicleId: vehicle.id,
            odometer: 12_500,
            fuelAmount: 40,
            fullRefill: true,
            skippedRefill: false,
          }),
        ),
      );
      await vi.waitFor(() => expect(onSuccess).toHaveBeenCalledWith(created));
    });

    // fullRefill/skippedRefill drive the server's consumption chain, so the payload flags matter.
    test("sends a partial refill when the Partial tab is selected", async () => {
      const post = vi.spyOn(api, "post").mockResolvedValue({ data: buildClientRefill() });
      const { screen } = renderForm();

      await selectVehicle(screen);
      await screen.getByRole("textbox", { name: "Odometer" }).fill("12500");
      await screen.getByRole("textbox", { name: "Amount" }).fill("20");
      await screen.getByRole("tab", { name: "Partial" }).click();
      await screen.getByRole("button", { name: "Submit refill" }).click();

      await vi.waitFor(() =>
        expect(post).toHaveBeenCalledWith(
          "/refills",
          expect.objectContaining({ fullRefill: false }),
        ),
      );
    });

    test("sends skippedRefill when the missed-previous-refill tab is Yes", async () => {
      const post = vi.spyOn(api, "post").mockResolvedValue({ data: buildClientRefill() });
      const { screen } = renderForm();

      await selectVehicle(screen);
      await screen.getByRole("textbox", { name: "Odometer" }).fill("12500");
      await screen.getByRole("textbox", { name: "Amount" }).fill("40");
      await screen.getByRole("tab", { name: "Yes" }).click();
      await screen.getByRole("button", { name: "Submit refill" }).click();

      await vi.waitFor(() =>
        expect(post).toHaveBeenCalledWith(
          "/refills",
          expect.objectContaining({ skippedRefill: true }),
        ),
      );
    });

    test("submits the odometer derived from the trip value, not the trip value itself", async () => {
      const post = vi.spyOn(api, "post").mockResolvedValue({ data: buildClientRefill() });
      const vehicle = buildAccessibleVehicle({ lastRefillOdometer: 10_000 });
      const { screen } = renderForm({}, [vehicle]);
      useRefillPreferencesStore().odometerInputMode = "trip";

      await selectVehicle(screen);
      await screen.getByPlaceholder("Trip value").fill("250");
      await screen.getByRole("textbox", { name: "Amount" }).fill("40");
      await screen.getByRole("button", { name: "Submit refill" }).click();

      await vi.waitFor(() =>
        expect(post).toHaveBeenCalledWith(
          "/refills",
          expect.objectContaining({ odometer: 10_250 }),
        ),
      );
    });

    test("puts the edited refill to its own endpoint instead of creating a new one", async () => {
      const initialRefill = buildClientRefill();
      const put = vi.spyOn(api, "put").mockResolvedValue({ data: initialRefill });
      const post = vi.spyOn(api, "post");

      const { screen } = renderForm({ mode: "edit", initialRefill });

      await screen.getByRole("textbox", { name: "Amount" }).fill("50");
      await screen.getByRole("button", { name: "Submit refill" }).click();

      await vi.waitFor(() =>
        expect(put).toHaveBeenCalledWith(
          `/refills/${initialRefill.id}`,
          expect.objectContaining({ vehicleId: initialRefill.vehicleId, fuelAmount: 50 }),
        ),
      );
      expect(post).not.toHaveBeenCalled();
    });

    test("blocks the submit and reports the missing fields when the form is empty", async () => {
      const post = vi.spyOn(api, "post");
      const { screen } = renderForm();

      await screen.getByRole("button", { name: "Submit refill" }).click();

      await expect.element(screen.getByText("Invalid Vehicle")).toBeVisible();
      await expect.element(screen.getByText("Odometer required")).toBeVisible();
      await expect.element(screen.getByText("add amount")).toBeVisible();
      expect(post).not.toHaveBeenCalled();
    });

    test("stays quiet while the user tabs through fields they have not filled yet", async () => {
      const { screen } = renderForm();

      await screen.getByRole("textbox", { name: "Amount" }).click();
      await screen.getByRole("textbox", { name: "Notes" }).click();

      await expect.element(screen.getByText("add amount")).not.toBeInTheDocument();
    });

    test("clears a reported error once the field is fixed, without another submit", async () => {
      const { screen } = renderForm();

      await screen.getByRole("button", { name: "Submit refill" }).click();
      await expect.element(screen.getByText("add amount")).toBeVisible();

      await screen.getByRole("textbox", { name: "Amount" }).fill("40");
      await screen.getByRole("textbox", { name: "Notes" }).click();

      await expect.element(screen.getByText("add amount")).not.toBeInTheDocument();
    });
  });

  describe("server errors", () => {
    test("shows a rejected refill's message above the form", async () => {
      vi.spyOn(api, "post").mockRejectedValue({
        response: { data: { message: "This refill overlaps an existing one" } },
      });
      const { screen } = renderForm();

      await selectVehicle(screen);
      await screen.getByRole("textbox", { name: "Odometer" }).fill("12500");
      await screen.getByRole("textbox", { name: "Amount" }).fill("40");
      await screen.getByRole("button", { name: "Submit refill" }).click();

      await expect
        .element(screen.getByTestId("form-error"))
        .toHaveTextContent("This refill overlaps an existing one");
    });

    test("attaches the error to the field the server names", async () => {
      vi.spyOn(api, "post").mockRejectedValue({
        response: {
          data: { field: "odometer", message: "Odometer is lower than the previous refill" },
        },
      });
      const { screen } = renderForm();

      await selectVehicle(screen);
      await screen.getByRole("textbox", { name: "Odometer" }).fill("500");
      await screen.getByRole("textbox", { name: "Amount" }).fill("40");
      await screen.getByRole("button", { name: "Submit refill" }).click();

      await expect
        .element(screen.getByText("Odometer is lower than the previous refill"))
        .toBeVisible();
      await expect.element(screen.getByTestId("form-error")).not.toBeInTheDocument();
    });
  });
});
