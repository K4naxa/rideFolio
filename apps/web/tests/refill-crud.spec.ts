import { expect, test } from "./playwright/fixtures";
import { createRefill } from "./helpers/refill";

/**
 * Refill CRUD flows. Vehicles (and their refills, via cascade) are cleaned up by
 * the auto `vehicles` fixture, and each seeded refill uses unique notes so the
 * timeline items can be targeted unambiguously.
 */

const refillEndpoints = {
  POST: /\/api\/refills$/,
  PUT: /\/api\/refills\/[^/]+$/,
  DELETE: /\/api\/refills\/[^/]+$/,
} as const;

/**
 * Resolves once the refill mutation itself has come back. The success view is
 * rendered from the response payload — consumption included — so assertions
 * fired straight after the submit click race the request on slower runners and
 * fail even though the figures do show up a beat later. Start this before the
 * click, await it after.
 */
function waitForRefillResponse(
  page: import("@playwright/test").Page,
  method: keyof typeof refillEndpoints,
) {
  return page.waitForResponse(
    (response) =>
      response.request().method() === method &&
      refillEndpoints[method].test(new URL(response.url()).pathname),
  );
}

/** Opens the refill creation modal from the sidebar's "new activity" popover. */
async function openCreateRefillModal(page: import("@playwright/test").Page) {
  await page.getByRole("button", { name: "New activity" }).first().click();
  await page.locator('[data-cy="create-refill-button"]').click();
  await expect(page.getByRole("dialog", { name: "Log a refill" })).toBeVisible();
}

/**
 * A timeline row renders as a button whose accessible name is
 * "<tag>, <headline>, <vehicle>, <date>" — the ledger layout prints no notes,
 * so rows are narrowed down with the header search instead.
 */
function refillRows(page: import("@playwright/test").Page) {
  return page.getByRole("button", { name: /^Refill,/ });
}

/** Types into the timeline's search box; it filters server-side after a debounce. */
async function searchTimeline(page: import("@playwright/test").Page, query: string) {
  await page.getByRole("textbox", { name: "Search the timeline" }).fill(query);
}

/** The single refill matching `uniqueNotes`, once the search has settled. */
async function findRefillOnTimeline(
  page: import("@playwright/test").Page,
  uniqueNotes: string,
) {
  await searchTimeline(page, uniqueNotes);
  const row = refillRows(page);
  await expect(row).toHaveCount(1);
  return row;
}

/** Opens the refill details dialog by clicking its timeline entry. */
async function openRefillDetailsFromTimeline(
  page: import("@playwright/test").Page,
  uniqueNotes: string,
) {
  await page.goto("/timeline");
  await (await findRefillOnTimeline(page, uniqueNotes)).click();
  const detailsDialog = page.getByRole("dialog", { name: "Fuel refill" });
  await expect(detailsDialog).toBeVisible();
  return detailsDialog;
}

test.describe("Create refill", () => {
  test("should require vehicle, odometer and amount", async ({ page }) => {
    await page.goto("/dashboard");
    await openCreateRefillModal(page);

    await page.locator('[data-cy="submit-refill-btn"]').click();

    await expect(page.getByText("Invalid Vehicle")).toBeVisible();
    await expect(page.getByText("Odometer required")).toBeVisible();
    await expect(page.getByText("add amount")).toBeVisible();
  });

  test("should create a refill and calculate consumption against the previous full refill", async ({
    page,
    vehicles,
  }) => {
    const vehicle = await vehicles.create({ name: "Refill Test Car" });
    // Baseline full refill two days ago: 10 000 km. The UI refill below at 10 500 km
    // with 40 L must yield 8.00 l/100km through the whole API consumption chain.
    await createRefill(page, {
      vehicleId: vehicle.id!,
      date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      odometer: 10000,
      fuelAmount: 45,
      notes: "baseline refill",
    });

    await page.goto("/dashboard");
    await openCreateRefillModal(page);

    // Vehicle picker (desktop dropdown)
    await page.getByRole("button", { name: "Select a vehicle" }).click();
    await page.getByRole("menu").getByText(vehicle.name).click();

    await page.getByRole("textbox", { name: "Odometer" }).fill("10500");
    await page.getByRole("textbox", { name: "Amount" }).fill("40");
    await page.getByRole("textbox", { name: "Unit price" }).fill("1.85");

    // total cost is derived from amount × unit price
    await expect(page.getByRole("textbox", { name: "Total cost" })).toHaveValue("74");

    await page.getByRole("textbox", { name: "Notes" }).fill("Created via e2e");

    const createResponsePromise = waitForRefillResponse(page, "POST");
    await page.locator('[data-cy="submit-refill-btn"]').click();
    const createResponse = await createResponsePromise;
    expect(createResponse.ok()).toBe(true);

    // Success view confirms the server accepted the refill and returned consumption.
    // It reuses RefillDetailsSection, so the figures read the same as the details
    // dialog: a "Consumption" hero over the Volume / Total Cost / Odometer rows.
    const successView = page.locator('[data-cy="refill-success-view"]');
    await expect(successView).toBeVisible();
    await expect(successView.getByText("Logged successfully")).toBeVisible();
    // The "Consumption" hero is itself the assertion that a figure came back:
    // RefillDetailsHero only renders it when `consumption.value` is set, and
    // otherwise shows "Your new baseline", "Partial fill" or "Previous refill
    // was missed". The figure is a <number-flow-vue> whose text content is the
    // whole digit reel ("0123456789") and whose value is spread across shadow
    // DOM nodes, so it is unassertable here — the timeline check below reads
    // the same number from plain text instead.
    //
    // `exact` matters: while the vehicle's refill series is still loading the
    // card shows ConsumptionRangeStripPlaceholder, whose SVG <title> reads
    // "Loading consumption history" and substring-matches this text — two hits,
    // strict mode violation. Only the hero label is exactly "Consumption".
    await expect(successView.getByText("Consumption", { exact: true })).toBeVisible();
    await expect(successView.getByText("40 L")).toBeVisible();
    await expect(successView.getByText("74.00 €")).toBeVisible();
    await successView.getByRole("button", { name: "Done" }).click();

    // The new refill shows up on the timeline with the calculated consumption
    await page.goto("/timeline");
    const row = await findRefillOnTimeline(page, "Created via e2e");
    await expect(row).toContainText("40 L");
    await expect(row).toContainText("8.0 L/100km");
  });
});

test.describe("Read refill", () => {
  test("should show refill details from the timeline", async ({ page, vehicles }) => {
    const vehicle = await vehicles.create({ name: "Details Car" });
    await createRefill(page, {
      vehicleId: vehicle.id!,
      odometer: 12345,
      fuelAmount: 42,
      costTotal: 80,
      pricePerUnit: 1.905,
      notes: "Details refill e2e",
    });

    const detailsDialog = await openRefillDetailsFromTimeline(page, "Details refill e2e");

    // The dialog shows the seeded values round-tripped through the API
    await expect(detailsDialog.getByText("Details Car")).toBeVisible();
    await expect(detailsDialog.getByText("42 L")).toBeVisible();
    await expect(detailsDialog.getByText("80.00 €")).toBeVisible();
    await expect(detailsDialog.getByText("12,345 km")).toBeVisible();
    await expect(detailsDialog.getByText("Details refill e2e")).toBeVisible();
  });
});

test.describe("Edit refill", () => {
  test("should edit a refill", async ({ page, vehicles }) => {
    const vehicle = await vehicles.create({ name: "Edit Refill Car" });
    await createRefill(page, {
      vehicleId: vehicle.id!,
      odometer: 15000,
      fuelAmount: 40,
      notes: "Before edit e2e",
    });

    const detailsDialog = await openRefillDetailsFromTimeline(page, "Before edit e2e");
    await detailsDialog.getByRole("button", { name: "Edit refill" }).click();

    // Edit modal opens prefilled; the vehicle cannot be changed
    const editDialog = page.getByRole("dialog", { name: "Edit refill" });
    await expect(editDialog).toBeVisible();
    await expect(editDialog.getByRole("textbox", { name: "Odometer" })).toHaveValue("15000");
    await expect(editDialog.getByRole("textbox", { name: "Amount" })).toHaveValue("40");
    await expect(editDialog.getByRole("button", { name: "Edit Refill Car" })).toBeDisabled();

    await editDialog.getByRole("textbox", { name: "Amount" }).fill("50");
    await editDialog.getByRole("textbox", { name: "Notes" }).fill("After edit e2e");

    const editResponsePromise = waitForRefillResponse(page, "PUT");
    await page.locator('[data-cy="submit-refill-btn"]').click();
    const editResponse = await editResponsePromise;
    expect(editResponse.ok()).toBe(true);

    const successView = page.locator('[data-cy="refill-success-view"]');
    await expect(successView.getByText("Updated successfully")).toBeVisible();
    await expect(successView.getByText("50 L")).toBeVisible();
    await successView.getByRole("button", { name: "Done" }).click();

    // Timeline reflects the edit
    await page.goto("/timeline");
    await expect(await findRefillOnTimeline(page, "After edit e2e")).toContainText("50 L");

    await searchTimeline(page, "Before edit e2e");
    await expect(page.getByText("No events found")).toBeVisible();
  });
});

test.describe("Delete refill", () => {
  test("should delete a refill from the edit modal", async ({ page, vehicles }) => {
    const vehicle = await vehicles.create({ name: "Doomed Refill Car" });
    await createRefill(page, {
      vehicleId: vehicle.id!,
      odometer: 20000,
      fuelAmount: 35,
      notes: "Doomed refill e2e",
    });

    const detailsDialog = await openRefillDetailsFromTimeline(page, "Doomed refill e2e");
    await detailsDialog.getByRole("button", { name: "Edit refill" }).click();

    const editDialog = page.getByRole("dialog", { name: "Edit refill" });
    await expect(editDialog).toBeVisible();
    await editDialog.getByRole("button", { name: "Delete refill" }).click();

    // Confirmation dialog shows what is being deleted
    const deleteDialog = page.getByRole("dialog", { name: "Delete Refill" });
    await expect(deleteDialog).toBeVisible();
    await expect(
      deleteDialog.getByText("Are you sure you want to delete this refill?"),
    ).toBeVisible();
    await expect(deleteDialog.getByText("20,000")).toBeVisible();

    // Wait on the DELETE response instead of the success toast — the toast
    // auto-dismisses and can expire before assertions run on slow CI runners.
    const deleteResponsePromise = waitForRefillResponse(page, "DELETE");
    await deleteDialog.getByRole("button", { name: "Delete refill" }).click();
    const deleteResponse = await deleteResponsePromise;
    expect(deleteResponse.ok()).toBe(true);

    await expect(deleteDialog).not.toBeVisible();

    // The refill is gone from the timeline
    await page.goto("/timeline");
    await searchTimeline(page, "Doomed refill e2e");
    await expect(page.getByText("No events found")).toBeVisible();
    await expect(refillRows(page)).toHaveCount(0);
  });
});
