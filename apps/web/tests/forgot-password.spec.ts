import { expect, test } from "./playwright/freshUserFixture";
import { waitForPasswordResetLink } from "./helpers/mailpit";

// Opt out of the shared authenticated storageState — the login flow IS the SUT,
// so this spec must start each test from a clean, unauthenticated browser.

test.describe("Forgot Password", () => {
  test("should reset forgotten password", async ({ page, freshUser: { user, setPassword, logout } }) => {
    const newPassword = "newPassword";
    await logout();

    const waitForSignIn = () =>
      page.waitForResponse((res) => res.url().includes("/auth/sign-in/email") && res.request().method() === "POST", {
        timeout: 5000,
      });

    await page.goto("/login");

    await page.getByRole("link", { name: "Forgot password?" }).click();
    await expect(page).toHaveURL(/\/forgot-password/);

    await page.getByRole("textbox", { name: "Email" }).fill(user.email);
    await page.getByRole("button", { name: "Send Reset Link" }).click();

    // Get validation that email was sent
    await expect(page.getByRole("listitem").getByText("Reset link sent!")).toBeVisible();

    const resetLink = await waitForPasswordResetLink(user.email);
    await page.goto(resetLink);

    await page.getByRole("textbox", { name: "New Password*", exact: true }).fill(newPassword);
    await page.getByRole("textbox", { name: "Confirm New Password*" }).fill(newPassword);
    await page.getByRole("button", { name: "Change Password" }).click();

    // We should be redirected to the login page
    await expect(page).toHaveURL(/\/login/);
    // Update freshUser's password so that the cleanup step can delete the user
    setPassword(newPassword);

    // Validate that old password is no longer valid
    await page.getByTestId("email-input").fill(user.email);
    await page.getByTestId("password-input").fill(user.password);

    await page.getByTestId("submit").click();
    const failedRes = await waitForSignIn();
    expect(failedRes.status()).toBe(401);
    await expect(page.getByTestId("form-error")).toContainText("Invalid email or password");

    // Login with new password
    await page.getByTestId("email-input").fill(user.email);
    await page.getByTestId("password-input").fill(newPassword);

    await page.getByTestId("submit").click();
    const successRes = await waitForSignIn();
    expect(successRes.status()).toBe(200);

    await expect(page).toHaveURL(/\/dashboard/);
  });
});
