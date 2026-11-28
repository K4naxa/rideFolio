import { expect, test } from "./playwright/freshUserFixture";
import { getSessionUser, openSettingsForm, settingsFormDialog, waitForAuthPost } from "./helpers/settings";

test.describe("Change username", () => {
  test("should change the username", async ({ page, freshUser: { user } }) => {
    const newName = `renamed_${Date.now()}`;

    await openSettingsForm(page, "profile", "username");
    const dialog = settingsFormDialog(page, "Change username");
    await expect(dialog).toBeVisible();

    await dialog.getByRole("textbox", { name: /^Username/ }).fill(newName);
    const response = waitForAuthPost(page, "update-user");
    await dialog.getByRole("button", { name: "Update username" }).click();
    expect((await response).status()).toBe(200);

    await expect(page.getByText("Username updated successfully.", { exact: true })).toBeVisible();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/settings\/profile$/);

    // The profile section re-reads the user, so the old name is gone from it
    await expect(page.getByText(newName).first()).toBeVisible();
    await expect(page.getByText(user.name, { exact: true })).toHaveCount(0);
    expect((await getSessionUser(page))?.name).toBe(newName);
  });

  test("should not submit an empty username", async ({ page, freshUser: { user } }) => {
    let requested = false;
    page.on("request", (req) => {
      if (req.url().includes("/api/auth/update-user")) requested = true;
    });

    await openSettingsForm(page, "profile", "username");
    const dialog = settingsFormDialog(page, "Change username");
    await dialog.getByRole("button", { name: "Update username" }).click();

    await expect(dialog.getByText("Username is required")).toBeVisible();
    expect(requested).toBe(false);
    expect((await getSessionUser(page))?.name).toBe(user.name);
  });
});
