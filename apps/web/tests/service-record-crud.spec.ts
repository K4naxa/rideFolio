import { expect, test } from "./playwright/fixtures";
import { createServiceRecord } from "./helpers/service";

/**
 * Service record CRUD flows. Vehicles (and their service records, via cascade)
 * are cleaned up by the auto `vehicles` fixture, and each seeded/created record
 * uses a unique title so the timeline items can be targeted unambiguously —
 * the title is also the row's own headline and the field the client-side
 * timeline search matches against (see `timelineFiltering.ts`).
 */

const serviceEndpoints = {
  POST: /\/api\/services$/,
  PUT: /\/api\/services\/[^/]+$/,
  DELETE: /\/api\/services\/[^/]+$/,
} as const;

/** Resolves once the service mutation itself has come back — see refill-crud.spec.ts for why this matters. */
function waitForServiceResponse(page: import("@playwright/test").Page, method: keyof typeof serviceEndpoints) {
  return page.waitForResponse(
    (response) =>
      response.request().method() === method && serviceEndpoints[method].test(new URL(response.url()).pathname),
  );
}

/** Opens the service creation modal from the sidebar's "new activity" popover. */
async function openCreateServiceModal(page: import("@playwright/test").Page) {
  await page.getByRole("button", { name: "New activity" }).first().click();
  await page.locator('[data-cy="create-service-button"]').click();
  await expect(page.getByRole("dialog", { name: "Log service" })).toBeVisible();
}

/**
 * A timeline row renders as a button whose accessible name is
 * "<tag>, <headline>, <vehicle>, <date>", and a service record's headline
 * *is* its title — unlike a refill, no unique-notes trick is needed to spot
 * one row among others.
 */
function serviceRows(page: import("@playwright/test").Page) {
  return page.getByRole("button", { name: /^Service,/ });
}

/** Types into the timeline's search box; it filters the already-loaded items client-side. */
async function searchTimeline(page: import("@playwright/test").Page, query: string) {
  await page.getByRole("textbox", { name: "Search the timeline" }).fill(query);
}

/** The single service record matching `title`, once the search has settled. */
async function findServiceOnTimeline(page: import("@playwright/test").Page, title: string) {
  await searchTimeline(page, title);
  const row = serviceRows(page);
  await expect(row).toHaveCount(1);
  return row;
}

/** Opens the service details dialog by clicking its timeline entry. */
async function openServiceDetailsFromTimeline(page: import("@playwright/test").Page, title: string) {
  await page.goto("/timeline");
  await (await findServiceOnTimeline(page, title)).click();
  const detailsDialog = page.getByRole("dialog", { name: "Service record" });
  await expect(detailsDialog).toBeVisible();
  return detailsDialog;
}

test.describe("Create service record", () => {
  test("should require vehicle, title and odometer", async ({ page }) => {
    await page.goto("/dashboard");
    await openCreateServiceModal(page);

    await page.getByRole("button", { name: "Create" }).click();

    // "Select a vehicle" also matches VehicleSelect's own placeholder text —
    // the validation message is the second match, rendered below the control.
    await expect(page.getByText("Select a vehicle").last()).toBeVisible();
    await expect(page.getByText("Give a title")).toBeVisible();
    await expect(page.getByText("odometer value required")).toBeVisible();
  });

  test("should create a service record with a part and show it on the timeline", async ({ page, vehicles }) => {
    const vehicle = await vehicles.create({ name: "Service Test Car" });

    await page.goto("/dashboard");
    await openCreateServiceModal(page);

    await page.getByRole("button", { name: "Select a vehicle" }).click();
    await page.getByRole("menu").getByText(vehicle.name).click();

    await page.getByRole("textbox", { name: "Title" }).fill("Created service via e2e");
    await page.getByRole("textbox", { name: "Odometer" }).fill("10500");
    await page.getByRole("textbox", { name: "Service provider" }).fill("Joe's Garage");
    await page.getByRole("textbox", { name: "Total cost" }).fill("125");

    await page.getByPlaceholder("What parts were serviced?").fill("Oil filter");
    await page.getByRole("button", { name: "Add" }).click();
    await expect(page.getByText("Oil filter")).toBeVisible();

    const createResponsePromise = waitForServiceResponse(page, "POST");
    await page.getByRole("button", { name: "Create" }).click();
    const createResponse = await createResponsePromise;
    expect(createResponse.ok()).toBe(true);

    // Unlike refills, there is no in-place success view — a successful submit
    // just leaves the form, the same way closing it does.
    await expect(page.getByRole("dialog", { name: "Log service" })).not.toBeVisible();

    // The new record shows up on the timeline with everything it was given.
    await page.goto("/timeline");
    const row = await findServiceOnTimeline(page, "Created service via e2e");
    await expect(row).toContainText("10,500 km");
    await expect(row).toContainText("Joe's Garage");
    await expect(row).toContainText("1 part");
    await expect(row).toContainText("125.00 €");
  });
});

test.describe("Read service record", () => {
  test("should show service record details from the timeline", async ({ page, vehicles }) => {
    const vehicle = await vehicles.create({ name: "Details Service Car" });
    await createServiceRecord(page, {
      vehicleId: vehicle.id!,
      title: "Details service e2e",
      odometer: 12345,
      serviceProvider: "Details Garage",
      costTotal: 80,
      notes: "Details service notes",
      parts: [
        {
          rawPartName: "Brake pads",
          productName: "Bosch WS10",
          positions: [],
        },
      ],
    });

    const detailsDialog = await openServiceDetailsFromTimeline(page, "Details service e2e");

    // The dialog shows the seeded values round-tripped through the API.
    await expect(detailsDialog.getByText("Details Service Car")).toBeVisible();
    await expect(detailsDialog.getByText("Details service e2e")).toBeVisible();
    // Unlike the timeline row (which groups digits), the details dialog's
    // `formatMeasurement` call defaults `grouped` to false.
    await expect(detailsDialog.getByText("12,345 km")).toBeVisible();
    await expect(detailsDialog.getByText("80.00 €")).toBeVisible();
    await expect(detailsDialog.getByText("Details Garage")).toBeVisible();
    await expect(detailsDialog.getByText("Details service notes")).toBeVisible();

    // The seeded part shows up in its own section.
    await expect(detailsDialog.getByText("Parts · 1")).toBeVisible();
    await expect(detailsDialog.getByText("Brake pads")).toBeVisible();
  });
});

test.describe("Edit service record", () => {
  test("should edit a service record", async ({ page, vehicles }) => {
    const vehicle = await vehicles.create({ name: "Edit Service Car" });
    await createServiceRecord(page, {
      vehicleId: vehicle.id!,
      title: "Before edit e2e",
      odometer: 15000,
    });

    const detailsDialog = await openServiceDetailsFromTimeline(page, "Before edit e2e");
    await detailsDialog.getByRole("button", { name: "Edit service" }).click();

    // Edit modal opens prefilled from the record being edited.
    const editDialog = page.getByRole("dialog", { name: "Edit service" });
    await expect(editDialog).toBeVisible();
    await expect(editDialog.getByRole("textbox", { name: "Title" })).toHaveValue("Before edit e2e");
    await expect(editDialog.getByRole("textbox", { name: "Odometer" })).toHaveValue("15000");

    await editDialog.getByRole("textbox", { name: "Title" }).fill("After edit e2e");
    await editDialog.getByRole("textbox", { name: "Odometer" }).fill("15500");

    const editResponsePromise = waitForServiceResponse(page, "PUT");
    await editDialog.getByRole("button", { name: "Save Changes" }).click();
    const editResponse = await editResponsePromise;
    expect(editResponse.ok()).toBe(true);

    await expect(page.getByRole("dialog", { name: "Edit service" })).not.toBeVisible();

    // Timeline reflects the edit, and the old title no longer matches anything.
    await page.goto("/timeline");
    await expect(await findServiceOnTimeline(page, "After edit e2e")).toContainText("15,500 km");

    await searchTimeline(page, "Before edit e2e");
    await expect(page.getByText("No events found")).toBeVisible();
  });
});

test.describe("Delete service record", () => {
  test("should delete a service record from the details dialog", async ({ page, vehicles }) => {
    const vehicle = await vehicles.create({ name: "Doomed Service Car" });
    await createServiceRecord(page, {
      vehicleId: vehicle.id!,
      title: "Doomed service e2e",
      odometer: 20000,
    });

    const detailsDialog = await openServiceDetailsFromTimeline(page, "Doomed service e2e");
    await detailsDialog.getByRole("button", { name: "Delete" }).click();

    // Confirmation dialog shows what is being deleted.
    const deleteDialog = page.getByRole("dialog", { name: "Delete service record" });
    await expect(deleteDialog).toBeVisible();
    await expect(deleteDialog.getByText("Are you sure you want to delete this service record?")).toBeVisible();
    await expect(deleteDialog.getByText("Doomed service e2e")).toBeVisible();

    // Wait on the DELETE response instead of a success toast — the toast
    // auto-dismisses and can expire before assertions run on slow CI runners.
    const deleteResponsePromise = waitForServiceResponse(page, "DELETE");
    await deleteDialog.getByRole("button", { name: "Delete service" }).click();
    const deleteResponse = await deleteResponsePromise;
    expect(deleteResponse.ok()).toBe(true);

    // Deleting closes both the confirmation and the details dialog behind it.
    await expect(deleteDialog).not.toBeVisible();
    await expect(page.getByRole("dialog", { name: "Service record" })).not.toBeVisible();

    // The record is gone from the timeline.
    await page.goto("/timeline");
    await searchTimeline(page, "Doomed service e2e");
    await expect(page.getByText("No events found")).toBeVisible();
    await expect(serviceRows(page)).toHaveCount(0);
  });
});
