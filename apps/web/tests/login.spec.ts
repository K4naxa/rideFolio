import { expect, test } from "@playwright/test";
import { createVerifiedUser } from "./helpers/users";

// Opt out of the shared authenticated storageState — the login flow IS the SUT,
// so this spec must start each test from a clean, unauthenticated browser.
test.use({ storageState: { cookies: [], origins: [] } });

test.describe("Login", () => {
  test("verified user can sign in with email and password", async ({ page }) => {
    const user = await createVerifiedUser(page);

    await page.goto("/login");
    await page.getByTestId("email-input").fill(user.email);
    await page.getByTestId("password-input").fill(user.password);
    await page.getByTestId("submit").click();

    // Even with valid creds, the router guard pushes any user without onboardingCompleted=true
    // to /onboarding (apps/web/src/router/index.ts). That's the expected landing for a fresh account.
    await expect(page).toHaveURL(/\/onboarding/);
  });
});
