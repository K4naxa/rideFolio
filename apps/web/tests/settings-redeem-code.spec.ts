import { expect, test } from "./playwright/freshUserFixture";
import type { Page } from "@playwright/test";
import { openSettingsForm, settingsFormDialog } from "./helpers/settings";

// BETA_USER is the one campaign the reference seed creates
// (apps/api/prisma/seeds/benefit-campaigns.ts): +2 vehicles, +500 MB, no expiry.
const SEEDED_CODE = "BETA_USER";

function waitForRedeem(page: Page) {
  return page.waitForResponse(
    (res) => res.url().includes("/api/grants/redemption-code/") && res.request().method() === "POST",
  );
}

test.describe("Redeem promo code", () => {
  test("should redeem a valid code once", async ({ page, freshUser: _ }) => {
    await openSettingsForm(page, "plan", "redeem");
    const dialog = settingsFormDialog(page, "Redeem a promo code");
    await expect(dialog).toBeVisible();

    await dialog.getByRole("textbox", { name: /^Promo code/ }).fill(SEEDED_CODE);
    let response = waitForRedeem(page);
    await dialog.getByRole("button", { name: "Redeem code" }).click();
    expect((await response).status()).toBe(201);

    await expect(page.getByText("Code redeemed successfully!", { exact: true })).toBeVisible();
    await expect(dialog.getByRole("heading", { name: "Beta user benefits" })).toBeVisible();
    await expect(dialog.getByText("2 Extra Vehicles")).toBeVisible();
    await expect(dialog.getByText("Valid forever")).toBeVisible();

    const grants = await (await page.context().request.get("/api/grants/my-grants")).json();
    expect(grants).toHaveLength(1);

    // The same code a second time is refused
    await dialog.getByRole("button", { name: "Redeem another code" }).click();
    await dialog.getByRole("textbox", { name: /^Promo code/ }).fill(SEEDED_CODE);
    response = waitForRedeem(page);
    await dialog.getByRole("button", { name: "Redeem code" }).click();
    expect((await response).status()).toBe(409);
    await expect(dialog.getByText("Code already redeemed")).toBeVisible();
  });

  test("should reject an unknown code", async ({ page, freshUser: _ }) => {
    await openSettingsForm(page, "plan", "redeem");
    const dialog = settingsFormDialog(page, "Redeem a promo code");

    await dialog.getByRole("textbox", { name: /^Promo code/ }).fill("NOT_A_REAL_CODE");
    const response = waitForRedeem(page);
    await dialog.getByRole("button", { name: "Redeem code" }).click();
    expect((await response).status()).toBe(404);

    await expect(dialog.getByText("Invalid code")).toBeVisible();
    const grants = await (await page.context().request.get("/api/grants/my-grants")).json();
    expect(grants).toHaveLength(0);
  });
});
