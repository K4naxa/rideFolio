import { expect, test } from "./playwright/freshUserFixture";
import { loginToTestUser } from "./helpers/auth-api";
import { openSettingsForm, settingsFormDialog, waitForAuthPost } from "./helpers/settings";

test.describe("Change password", () => {
  test("should change the password", async ({ page, freshUser: { user, setPassword } }) => {
    const newPassword = "newPassword123";

    await openSettingsForm(page, "security", "password");
    const dialog = settingsFormDialog(page, "Change password");
    await expect(dialog).toBeVisible();

    await dialog.getByLabel(/^Current password/).fill(user.password);
    await dialog.getByLabel(/^New password/).fill(newPassword);
    await dialog.getByLabel(/^Confirm new password/).fill(newPassword);
    const response = waitForAuthPost(page, "change-password");
    await dialog.getByRole("button", { name: "Update password" }).click();
    expect((await response).status()).toBe(200);
    setPassword(newPassword);

    await expect(page.getByText("Password updated successfully.", { exact: true })).toBeVisible();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/settings\/security$/);

    // Old password no longer signs in, the new one does
    await expect(loginToTestUser(page, { email: user.email, password: user.password })).rejects.toThrow(/401/);
    await loginToTestUser(page, { email: user.email, password: newPassword });
  });

  test("should flag a wrong current password", async ({ page, freshUser: { user } }) => {
    await openSettingsForm(page, "security", "password");
    const dialog = settingsFormDialog(page, "Change password");

    await dialog.getByLabel(/^Current password/).fill("notMyPassword");
    await dialog.getByLabel(/^New password/).fill("newPassword123");
    await dialog.getByLabel(/^Confirm new password/).fill("newPassword123");
    const response = waitForAuthPost(page, "change-password");
    await dialog.getByRole("button", { name: "Update password" }).click();
    expect((await response).status()).toBe(400);

    await expect(dialog.getByText("Incorrect password")).toBeVisible();
    await expect(dialog).toBeVisible();

    // The original password still works
    await loginToTestUser(page, { email: user.email, password: user.password });
  });

  test("should not submit when the new passwords do not match", async ({ page, freshUser: { user } }) => {
    let requested = false;
    page.on("request", (req) => {
      if (req.url().includes("/api/auth/change-password")) requested = true;
    });

    await openSettingsForm(page, "security", "password");
    const dialog = settingsFormDialog(page, "Change password");

    await dialog.getByLabel(/^Current password/).fill(user.password);
    await dialog.getByLabel(/^New password/).fill("newPassword123");
    await dialog.getByLabel(/^Confirm new password/).fill("differentPassword123");
    await dialog.getByRole("button", { name: "Update password" }).click();

    await expect(dialog.getByText("New password and confirmation do not match")).toBeVisible();
    expect(requested).toBe(false);
  });
});
