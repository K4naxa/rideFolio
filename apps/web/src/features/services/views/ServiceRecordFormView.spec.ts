import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import type { ServiceRecordView, Vehicle } from "@repo/validation";
import { renderWithApp } from "@/test/renderWithApp.ts";
import { buildAccessibleVehicle } from "@/test/refill-factories.ts";
import { buildServiceRecord } from "@/test/service-factories.ts";
import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/queries/queryKeys.ts";
import ServiceRecordFormView from "@/features/services/views/ServiceRecordFormView.vue";

// Vitest's browser viewport defaults to a phone (414px), which would put `useIsMobile`
// into its drawer branch. Ask for a desktop window so VehicleSelect renders the dropdown
// and the parts list renders in its own column rather than being folded into the form.
beforeEach(async () => {
  await page.viewport(1280, 900);
});

afterEach(() => vi.restoreAllMocks());

function renderForm(props: Record<string, unknown> = {}, vehicles: Vehicle[] = [buildAccessibleVehicle()]) {
  const screen = renderWithApp(ServiceRecordFormView, { props });
  screen.queryClient.setQueryData(queryKeys.vehicles.all, vehicles);
  // Parts catalog/suggestions are queried unconditionally by the form — leaving them
  // unseeded keeps `isReady` false, which is fine for tests not exercising parts.
  screen.queryClient.setQueryData(queryKeys.services.parts.catalog, { parts: [], positionsByVehicleType: {} });
  screen.queryClient.setQueryData(queryKeys.services.parts.suggestions, []);
  return { screen, vehicles };
}

/** Seeds the cache `useServiceRecord` reads from — the real query resolves against it. */
function renderEditForm(serviceRecord: ServiceRecordView, vehicles: Vehicle[] = [buildAccessibleVehicle()]) {
  const { screen } = renderForm({ id: serviceRecord.id }, vehicles);
  screen.queryClient.setQueryData(queryKeys.services.byId(serviceRecord.id), serviceRecord);
  return { screen };
}

const selectVehicle = async (screen: ReturnType<typeof renderForm>["screen"], name = "Test Car") => {
  await screen.getByRole("button", { name: "Select a vehicle" }).click();
  await screen.getByText(name).click();
};

const submitButton = (
  screen: ReturnType<typeof renderForm>["screen"],
  label: "Create" | "Save Changes" = "Create",
) => screen.getByRole("button", { name: label });

describe("ServiceRecordFormView", () => {
  describe("rendering", () => {
    test("renders every field of the service form", async () => {
      const { screen } = renderForm();

      await expect.element(screen.getByText("Vehicle", { exact: true })).toBeVisible();
      await expect.element(screen.getByText("Date", { exact: true })).toBeVisible();
      await expect.element(screen.getByText("Time", { exact: true })).toBeVisible();
      await expect.element(screen.getByRole("textbox", { name: "Title" })).toBeVisible();
      await expect.element(screen.getByRole("textbox", { name: "Odometer" })).toBeVisible();
      await expect.element(screen.getByRole("textbox", { name: "Service provider" })).toBeVisible();
      await expect.element(screen.getByRole("textbox", { name: "Total cost" })).toBeVisible();
      await expect.element(screen.getByRole("textbox", { name: "Notes" })).toBeVisible();
      await expect.element(screen.getByText("Serviced parts")).toBeVisible();
    });

    test("titles the dialog for a new record", async () => {
      const { screen } = renderForm();

      await expect.element(screen.getByText("Log service")).toBeVisible();
      await expect.element(submitButton(screen, "Create")).toBeVisible();
    });

    test("titles the dialog for an edit", async () => {
      const serviceRecord = buildServiceRecord();
      const { screen } = renderEditForm(serviceRecord);

      await expect.element(screen.getByText("Edit service")).toBeVisible();
      await expect.element(submitButton(screen, "Save Changes")).toBeVisible();
    });

    test("prefills the fields from the service record being edited", async () => {
      const vehicle = buildAccessibleVehicle();
      const serviceRecord = buildServiceRecord({
        vehicleId: vehicle.id,
        title: "Timing belt replacement",
        serviceProvider: "Joe's Garage",
        costTotal: 450.75,
        notes: "Replaced belt and tensioner",
      });
      const { screen } = renderEditForm(serviceRecord, [vehicle]);

      await expect.element(screen.getByRole("textbox", { name: "Title" })).toHaveValue("Timing belt replacement");
      await expect
        .element(screen.getByRole("textbox", { name: "Service provider" }))
        .toHaveValue("Joe's Garage");
      await expect.element(screen.getByRole("textbox", { name: "Total cost" })).toHaveValue("450.75");
      await expect
        .element(screen.getByRole("textbox", { name: "Notes" }))
        .toHaveValue("Replaced belt and tensioner");
      await expect.element(screen.getByRole("button", { name: vehicle.name })).toBeVisible();
    });

    test("prefills the parts list from the record being edited", async () => {
      const serviceRecord = buildServiceRecord({
        items: [
          {
            rawPartName: "Oil filter",
            canonicalPartId: null,
            productName: "Mann W712",
            notes: null,
            cost: 12.5,
            positions: [],
            attachments: [],
          },
        ],
      });
      const { screen } = renderEditForm(serviceRecord);

      await expect.element(screen.getByText("Oil filter")).toBeVisible();
      await expect.element(screen.getByText("No parts added yet")).not.toBeInTheDocument();
    });
  });

  describe("submitting", () => {
    test("posts a new service record with the entered fields", async () => {
      const created = buildServiceRecord();
      const post = vi.spyOn(api, "post").mockResolvedValue({ data: created });

      const vehicle = buildAccessibleVehicle();
      const { screen } = renderForm({}, [vehicle]);

      await selectVehicle(screen);
      await screen.getByRole("textbox", { name: "Title" }).fill("Oil change");
      await screen.getByRole("textbox", { name: "Odometer" }).fill("12500");
      await submitButton(screen).click();

      await vi.waitFor(() =>
        expect(post).toHaveBeenCalledWith(
          "/services",
          expect.objectContaining({ vehicleId: vehicle.id, title: "Oil change", odometer: 12_500 }),
        ),
      );
    });

    test("includes a typed part in the create payload", async () => {
      const post = vi.spyOn(api, "post").mockResolvedValue({ data: buildServiceRecord() });
      const { screen } = renderForm();

      await selectVehicle(screen);
      await screen.getByRole("textbox", { name: "Title" }).fill("Oil change");
      await screen.getByRole("textbox", { name: "Odometer" }).fill("12500");
      await screen.getByPlaceholder("What parts were serviced?").fill("Oil filter");
      await screen.getByRole("button", { name: "Add" }).click();
      await submitButton(screen).click();

      await vi.waitFor(() =>
        expect(post).toHaveBeenCalledWith(
          "/services",
          expect.objectContaining({
            parts: [expect.objectContaining({ rawPartName: "Oil filter" })],
          }),
        ),
      );
    });

    test("puts the edited record to its own endpoint instead of creating a new one", async () => {
      const serviceRecord = buildServiceRecord();
      const put = vi.spyOn(api, "put").mockResolvedValue({ data: serviceRecord });
      const post = vi.spyOn(api, "post");

      const { screen } = renderEditForm(serviceRecord);

      await screen.getByRole("textbox", { name: "Title" }).fill("Updated title");
      await submitButton(screen, "Save Changes").click();

      await vi.waitFor(() =>
        expect(put).toHaveBeenCalledWith(
          `/services/${serviceRecord.id}`,
          expect.objectContaining({ vehicleId: serviceRecord.vehicleId, title: "Updated title" }),
        ),
      );
      expect(post).not.toHaveBeenCalled();
    });

    test("navigates back once the service record is created", async () => {
      vi.spyOn(api, "post").mockResolvedValue({ data: buildServiceRecord() });
      const vehicle = buildAccessibleVehicle();
      const { screen } = renderForm({}, [vehicle]);
      const replace = vi.spyOn(screen.router, "replace");
      const back = vi.spyOn(screen.router, "back");

      await selectVehicle(screen);
      await screen.getByRole("textbox", { name: "Title" }).fill("Oil change");
      await screen.getByRole("textbox", { name: "Odometer" }).fill("12500");
      await submitButton(screen).click();

      // ServiceRecordFormView has no in-place success view (unlike refills) — it
      // leaves the form via the shared responsive-navigation `goBack` helper,
      // which either pops browser history or replaces to the dashboard.
      await vi.waitFor(() => expect(replace.mock.calls.length + back.mock.calls.length).toBeGreaterThan(0));
    });

    test("blocks the submit and reports the missing fields when the form is empty", async () => {
      const post = vi.spyOn(api, "post");
      const { screen } = renderForm();

      await submitButton(screen).click();

      // "Select a vehicle" also matches VehicleSelect's own placeholder text — the
      // validation message is the second match, rendered below the control.
      // Date has no equivalent message: the form defaults it to "now", so it is
      // never actually empty and always passes validation.
      await expect.element(screen.getByText("Select a vehicle").last()).toBeVisible();
      await expect.element(screen.getByText("Give a title")).toBeVisible();
      await expect.element(screen.getByText("odometer value required")).toBeVisible();
      expect(post).not.toHaveBeenCalled();
    });

    test("clears a reported error once the field is fixed, without another submit", async () => {
      const { screen } = renderForm();

      await submitButton(screen).click();
      await expect.element(screen.getByText("Give a title")).toBeVisible();

      await screen.getByRole("textbox", { name: "Title" }).fill("Oil change");
      await screen.getByRole("textbox", { name: "Notes" }).click();

      await expect.element(screen.getByText("Give a title")).not.toBeInTheDocument();
    });

    // Unlike refills, a service record's vehicle is editable after creation —
    // there is no per-vehicle consumption chain tying it down.
    test("leaves the vehicle selector editable while editing", async () => {
      const vehicle = buildAccessibleVehicle({ name: "Old Tractor" });
      const serviceRecord = buildServiceRecord({ vehicleId: vehicle.id });
      const { screen } = renderEditForm(serviceRecord, [vehicle]);

      await expect.element(screen.getByRole("button", { name: "Old Tractor" })).toBeEnabled();
    });
  });

  describe("server errors", () => {
    test("shows a rejected record's message above the form", async () => {
      vi.spyOn(api, "post").mockRejectedValue({
        response: { data: { message: "This service overlaps an existing one" } },
      });
      const { screen } = renderForm();

      await selectVehicle(screen);
      await screen.getByRole("textbox", { name: "Title" }).fill("Oil change");
      await screen.getByRole("textbox", { name: "Odometer" }).fill("12500");
      await submitButton(screen).click();

      await expect
        .element(screen.getByTestId("form-error"))
        .toHaveTextContent("This service overlaps an existing one");
    });

    test("attaches the error to the field the server names", async () => {
      vi.spyOn(api, "post").mockRejectedValue({
        response: {
          data: { field: "odometer", message: "Odometer is lower than the previous service" },
        },
      });
      const { screen } = renderForm();

      await selectVehicle(screen);
      await screen.getByRole("textbox", { name: "Title" }).fill("Oil change");
      await screen.getByRole("textbox", { name: "Odometer" }).fill("500");
      await submitButton(screen).click();

      await expect
        .element(screen.getByText("Odometer is lower than the previous service"))
        .toBeVisible();
      await expect.element(screen.getByTestId("form-error")).not.toBeInTheDocument();
    });
  });
});
