import path from "node:path";
import { expect, test } from "./playwright/fixtures";

const VEHICLE_IMAGE_PATH = path.join(import.meta.dirname, "assets", "vehicle-image.jpg");

test.describe("Create vehicle", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/dashboard");
  });

  test("should require name and type", async ({ page }) => {
    // Open Vehicle creation modal
    await page.getByRole("button", { name: "Create Vehicle", exact: true }).click();

    // Submit form
    await page.getByTestId("submit").click();

    // Submit form
    await expect(page.getByText("Vehicle name is required")).toBeVisible();
    await expect(page.getByText("Vehicle type is required")).toBeVisible();
  });

  test("should create a vehicle", async ({ page }) => {
    await page.getByRole("button", { name: "Create Vehicle", exact: true }).click();

    const fileChooserPromise = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: "Drop the vehicles image here" }).click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles(VEHICLE_IMAGE_PATH);

    await page.getByRole("textbox", { name: "Vehicle name*" }).fill("Test vehicle");
    await page.getByTestId("vehicle-type-select").click();
    await page.getByText("car").click();

    await page.getByRole("textbox", { name: "Make" }).fill("Audi");
    await page.getByRole("textbox", { name: "Model" }).fill("R8");
    await page.getByRole("spinbutton", { name: "Year" }).fill("2022");

    await page.getByTestId("odometer-type-select").click();

    await page.getByText("Mile").click();

    await page.getByRole("spinbutton", { name: "Odometer" }).fill("20000");

    await page.getByTestId("fuel-type-select").click();
    await page.getByText("Diesel").click();

    await page.getByRole("textbox", { name: "VIN" }).fill("JKAVN2C1XCA049464");
    await page.getByRole("textbox", { name: "License plate" }).fill("8PXZ551");

    await page.getByRole("button", { name: "Create vehicle" }).click();

    // user was redirected to the vehicle page
    await page.waitForURL(/\/vehicles\/[a-z0-9-]+/i);
    await expect(page).toHaveURL(/\/vehicles\/[a-z0-9-]+/i);

    // page renders vehicle hero
    const hero = page.locator('[data-testid="vehicle-hero"]');
    await expect(hero).toBeVisible();

    // validate that data survived the round-trip.
    // The name appears twice — in the hero breadcrumb and in the heading.
    await expect(hero.getByText("Test vehicle").first()).toBeVisible();
    await expect(hero.getByText("Audi")).toBeVisible();
    await expect(hero.getByText("R8")).toBeVisible();
    await expect(hero.getByText("2022")).toBeVisible();
    await expect(hero.getByText("JKAVN2C1XCA049464")).toBeVisible();
    await expect(hero.getByText("8PXZ551")).toBeVisible();

    // vehicle image is visible. The hero renders it once, full-bleed — it used
    // to also repeat as an inset thumbnail, which the design removed.
    await expect(hero.getByRole("img", { name: "vehicle-image.jpg" }).first()).toBeVisible();
  });
});

test.describe("Edit vehicle", () => {
  test("should edit vehicle", async ({ page, vehicles }) => {
    const vehicle = await vehicles.create({
      name: "Not Edited",
      licensePlate: "XXX-666",
      make: "test make",
      model: "test model",
      year: 2022,
    });
    await page.goto(`/vehicles/${vehicle.id}`);

    // Validate that the vehicle name is correct
    const vehicleHero = page.getByTestId("vehicle-hero");
    await expect(vehicleHero.getByText(vehicle.name).first()).toBeVisible();
    await expect(vehicleHero.getByText(vehicle.licensePlate!)).toBeVisible();
    await expect(vehicleHero.getByText(vehicle.make!)).toBeVisible();
    await expect(vehicleHero.getByText(vehicle.model!)).toBeVisible();
    await expect(vehicleHero.getByText(vehicle.year!.toString())).toBeVisible();

    // Open the vehicle edit modal
    await page.getByTestId("vehicle-controls").click();
    const vehicleControlsContent = page.getByTestId("vehicle-controls-content");
    await vehicleControlsContent.getByText("Edit").click();

    // Validate that the modal is open and contains the correct data
    await expect(page.getByRole("textbox", { name: "Vehicle name*" })).toHaveValue(vehicle.name);
    await expect(page.getByRole("textbox", { name: "License plate" })).toHaveValue(vehicle.licensePlate!);
    await page.getByRole("textbox", { name: "Vehicle name*" }).fill("Edit Completed");
    await page.getByRole("textbox", { name: "Make" }).fill("make edit");
    await page.getByRole("textbox", { name: "Model" }).fill("model edit");
    await page.getByRole("spinbutton", { name: "Year" }).fill("1999");
    await page.getByRole("textbox", { name: "License plate" }).fill("ZZ-99");
    await page.getByTestId("submit").click();

    await expect(page.getByRole("listitem").filter({ hasText: "Vehicle updated" })).toBeVisible();
    await expect(page.getByTestId("vehicle-name")).toContainText("Edit Completed");
    await expect(page.getByTestId("vehicle-hero")).toContainText("make edit");
    await expect(page.getByTestId("vehicle-hero")).toContainText("model edit");
    await expect(page.getByTestId("vehicle-hero")).toContainText("ZZ-99");
    await expect(page.getByTestId("vehicle-hero")).toContainText("1999");
  });
});

test.describe("Delete vehicle", () => {
  test("should delete vehicle", async ({ page, vehicles }) => {
    const vehicle = await vehicles.create({ name: "Doomed Vehicle" });
    await page.goto(`/vehicles/${vehicle.id}`);

    // Open the dropdown and click Delete
    await page.getByTestId("vehicle-controls").click();
    const vehicleControlsContent = page.getByTestId("vehicle-controls-content");
    await vehicleControlsContent.getByText("Delete").click();

    // confirmation dialog should be visible
    const deleteDialog = page.getByRole("dialog", { name: "Delete Vehicle" });
    await expect(deleteDialog).toBeVisible();

    // Validate that the dialog contains the correct vehicle name
    await expect(deleteDialog.getByText(vehicle.name)).toBeVisible();
    // delete the vehicle
    await deleteDialog.getByRole("button", { name: "Delete" }).click();

    // Confirmation dialog should be closed and user should be redirected to the dashboard
    await expect(deleteDialog).not.toBeVisible();
    await expect(page.getByRole("listitem").filter({ hasText: "Vehicle deleted" })).toBeVisible();

    await page.waitForURL("/dashboard");

    // user should not see the deleted vehicle in the list
    await expect(page.getByText(vehicle.name)).toHaveCount(0);
  });
});
