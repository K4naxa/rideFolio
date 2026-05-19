import { expect, test } from "@playwright/test";
import { waitForVerificationLink } from "./helpers/mailpit";
import { deleteTestUser } from "./helpers/auth-api";
import { buildTestUser } from "./helpers/users";

// Opt out of the shared authenticated storageState — registration starts
// unauthenticated by definition.
test.use({ storageState: { cookies: [], origins: [] } });
test.afterEach(async ({ page }) => {
  await deleteTestUser(page);
});

test.describe("Registration", () => {
  test("registers, verifies email, and lands on onboarding", async ({ page }) => {
    const user = buildTestUser();

    await page.goto("/register");
    await page.getByTestId("email-input").fill(user.email);
    await page.getByTestId("password-input").fill(user.password);
    await page.getByTestId("confirm-password-input").fill(user.password);
    await page.getByTestId("username-input").fill(user.name);
    await page.getByTestId("submit").click();

    await expect(page).toHaveURL(/\/verify-email/);
    await expect(page.getByRole("heading", { name: /verify your email/i })).toBeVisible();
    await expect(page.getByText(user.email)).toBeVisible();

    const verificationUrl = await waitForVerificationLink(user.email);
    await page.goto(verificationUrl);

    await expect(page).toHaveURL(/\/onboarding/);
  });
});
