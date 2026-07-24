import { expect, test } from "./playwright/fixtures";

import { deleteTestUser } from "./helpers/auth-api";
import { createReadyTestUser } from "./helpers/users";
import { createVehicle } from "./helpers/vehicle";
import { FRONTEND_URL } from "../playwright.config";

// A well-formed cuid that was never persisted. The API validates :vehicleId with z.cuid2(),
// so this exercises the real "row doesn't exist" 404 rather than the param-validation path.
const MISSING_VEHICLE_ID = "cjld2cjxh0000qzrmn831i7rn";

// Not a cuid, so the API rejects the param with a 400 before it ever reaches the database.
// A typo'd or truncated shared link looks exactly like this.
const MALFORMED_VEHICLE_ID = "not-a-real-vehicle-id";

test.describe("Vehicle not found", () => {
  test("shows the not-found state for a vehicle that doesn't exist", async ({ page }) => {
    await page.goto(`/vehicles/${MISSING_VEHICLE_ID}`);

    await expect(page.getByTestId("vehicle-not-found")).toBeVisible();
    await expect(page.getByText("Vehicle not available")).toBeVisible();

    // The broken-looking vehicle chrome must not render alongside it.
    await expect(page.getByTestId("vehicle-hero")).toHaveCount(0);

    // We render in place rather than redirecting, so the user keeps the URL they arrived on
    // and never lands on the global catch-all 404 page.
    await expect(page).toHaveURL(`/vehicles/${MISSING_VEHICLE_ID}`);
    await expect(page.getByText("404 - Not Found")).toHaveCount(0);
  });

  test("shows the not-found state for a malformed vehicle id", async ({ page }) => {
    await page.goto(`/vehicles/${MALFORMED_VEHICLE_ID}`);

    await expect(page.getByTestId("vehicle-not-found")).toBeVisible();
    await expect(page.getByTestId("vehicle-hero")).toHaveCount(0);
  });

  test("shows the not-found state for a vehicle owned by another user", async ({ page, browser }) => {
    // The vehicle has to stay alive and owned by someone else for the whole assertion —
    // deleting the owner first would cascade the vehicle away and silently turn this into
    // the "doesn't exist" case, which would pass for the wrong reason.
    const ownerPage = await browser.newPage({ storageState: undefined, baseURL: FRONTEND_URL });

    try {
      await createReadyTestUser(ownerPage);
      const foreignVehicle = await createVehicle(ownerPage, { name: "Someone Elses Car", licensePlate: "SECRET-1" });

      await page.goto(`/vehicles/${foreignVehicle.id}`);

      await expect(page.getByTestId("vehicle-not-found")).toBeVisible();
      await expect(page.getByTestId("vehicle-hero")).toHaveCount(0);

      // The 404 must not leak anything about a vehicle this user can't see.
      await expect(page.getByText("Someone Elses Car")).toHaveCount(0);
      await expect(page.getByText("SECRET-1")).toHaveCount(0);
    } finally {
      // Deleting the owner cascades their vehicle, so no cleanup is needed for it here.
      await deleteTestUser(ownerPage);
      await ownerPage.close();
    }
  });

  test("returns the user to the dashboard from the not-found state", async ({ page }) => {
    await page.goto(`/vehicles/${MISSING_VEHICLE_ID}`);

    await page.getByTestId("vehicle-not-found").getByRole("link", { name: "Back to dashboard" }).click();

    await expect(page).toHaveURL("/dashboard");
  });

  test("still renders a vehicle the user does own", async ({ page, vehicles }) => {
    // Guards against the not-found state swallowing the happy path — a query that errors for
    // any other reason (or a guard that's too eager) would show it on a perfectly valid vehicle.
    const vehicle = await vehicles.create({ name: "My Own Car" });

    await page.goto(`/vehicles/${vehicle.id}`);

    await expect(page.getByTestId("vehicle-hero")).toBeVisible();
    await expect(page.getByTestId("vehicle-not-found")).toHaveCount(0);
  });
});
