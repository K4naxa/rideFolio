import { expect, test } from "./playwright/freshUserFixture";
import { waitForVerificationLink } from "./helpers/mailpit";
import { buildTestUser } from "./helpers/users";
import { getSessionUser, openSettingsForm, settingsFormDialog, waitForAuthPost } from "./helpers/settings";

test.describe("Change email", () => {
  test("should change the email once the new address is confirmed", async ({ page, freshUser: { user } }) => {
    const newEmail = buildTestUser().email;

    await openSettingsForm(page, "security", "email");
    const dialog = settingsFormDialog(page, "Change email");
    await expect(dialog).toBeVisible();

    await dialog.getByRole("textbox", { name: /^New email address/ }).fill(newEmail);
    const response = waitForAuthPost(page, "change-email");
    await dialog.getByRole("button", { name: "Update email" }).click();
    expect((await response).status()).toBe(200);

    await expect(page.getByText("Request to change email sent.")).toBeVisible();
    await expect(dialog).toBeHidden();

    // Nothing changes until the link in the new inbox is followed
    expect((await getSessionUser(page))?.email).toBe(user.email);

    const verificationUrl = await waitForVerificationLink(newEmail);
    await page.goto(verificationUrl);
    await page.waitForURL(/\/dashboard/);

    expect((await getSessionUser(page))?.email).toBe(newEmail);
    await page.goto("/settings/security");
    await expect(page.getByText(newEmail)).toBeVisible();
  });

  test("should reject the current email", async ({ page, freshUser: { user } }) => {
    await openSettingsForm(page, "security", "email");
    const dialog = settingsFormDialog(page, "Change email");

    await dialog.getByRole("textbox", { name: /^New email address/ }).fill(user.email.toUpperCase());
    await dialog.getByRole("button", { name: "Update email" }).click();

    await expect(dialog.getByText("New email must be different from your current email")).toBeVisible();
    await expect(dialog).toBeVisible();
  });
});
