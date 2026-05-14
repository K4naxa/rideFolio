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

    // validate that data survived the round-trip
    await expect(hero.getByText("Test vehicle")).toBeVisible();
    await expect(hero.getByText("Audi")).toBeVisible();
    await expect(hero.getByText("R8")).toBeVisible();
    await expect(hero.getByText("2022")).toBeVisible();
    await expect(hero.getByText("JKAVN2C1XCA049464")).toBeVisible();
    await expect(hero.getByText("8PXZ551")).toBeVisible();

    // vehicle image is visible
    await expect(hero.getByRole("img", { name: "vehicle-image.jpg" }).nth(1)).toBeVisible();
  });
});
