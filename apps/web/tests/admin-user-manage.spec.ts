import { expect, test } from "./playwright/adminFixture";
import { getActiveTestSession } from "./helpers/auth-api";
import { getSessionUserId, openManageMenu, signInStatus, waitForAdminPost } from "./helpers/admin";
import { E2E_ADMIN } from "../playwright.config";

// The one campaign the reference seed creates (apps/api/prisma/seeds/benefit-campaigns.ts).
const SEEDED_CAMPAIGN = "Default Beta Campaign";

test.describe("Managing a user as an admin", () => {
  test("gifts an active campaign, once", async ({ page, adminPage, freshUser }) => {
    const user = { id: await getSessionUserId(page), name: freshUser.user.name };

    await openManageMenu(adminPage, user);
    await adminPage.getByRole("menuitem", { name: "Gift a benefit" }).click();
    const dialog = adminPage.getByRole("dialog", { name: "Gift a benefit" });
    await dialog.getByRole("radio", { name: new RegExp(SEEDED_CAMPAIGN) }).check();
    const response = waitForAdminPost(adminPage, user.id, "grants");
    await dialog.getByRole("button", { name: "Gift benefit" }).click();
    expect((await response).status()).toBe(204);

    await expect(adminPage.getByText(`Benefit gifted to ${user.name}`, { exact: true })).toBeVisible();
    await expect(dialog).toBeHidden();

    // The user has it, as they would see it in their plan settings.
    const grants = await (await page.context().request.get("/api/grants/my-grants")).json();
    expect(grants).toEqual([expect.objectContaining({ name: "Beta user benefits" })]);

    // A campaign is given once per user.
    await adminPage.getByRole("button", { name: `Manage ${user.name}` }).click();
    await adminPage.getByRole("menuitem", { name: "Gift a benefit" }).click();
    await expect(dialog.getByText("Already given")).toBeVisible();
    await expect(dialog.getByRole("radio", { name: new RegExp(SEEDED_CAMPAIGN) })).toBeDisabled();
  });

  test("signs the user out of every device", async ({ page, adminPage, freshUser }) => {
    const user = { id: await getSessionUserId(page), name: freshUser.user.name };
    expect(await getActiveTestSession(page)).toBe(true);

    await openManageMenu(adminPage, user);
    await adminPage.getByRole("menuitem", { name: "Sign out of all devices" }).click();
    const response = waitForAdminPost(adminPage, user.id, "sign-out");
    await adminPage.getByRole("button", { name: "Sign out everywhere" }).click();
    expect((await response).status()).toBe(204);

    await expect(adminPage.getByText(`${user.name} is signed out everywhere`, { exact: true })).toBeVisible();
    expect(await getActiveTestSession(page)).toBe(false);
  });

  test("bans the user until the ban is lifted", async ({ page, adminPage, freshUser }) => {
    const user = { id: await getSessionUserId(page), name: freshUser.user.name };

    try {
      await openManageMenu(adminPage, user);
      await adminPage.getByRole("menuitem", { name: "Ban user" }).click();
      const dialog = adminPage.getByRole("dialog", { name: "Ban user" });
      await dialog.getByText("1 day", { exact: true }).click();
      await dialog.getByRole("textbox", { name: /^Reason/ }).fill("Spam in shared group notes");
      const response = waitForAdminPost(adminPage, user.id, "ban");
      await dialog.getByRole("button", { name: "Ban user" }).click();
      expect((await response).status()).toBe(204);

      // The details say so, with the admin-only reason.
      const details = adminPage.getByRole("complementary", { name: "User details" });
      await expect(details.getByText(/^Sign-in blocked until/)).toBeVisible();
      await expect(details.getByText("Reason: Spam in shared group notes")).toBeVisible();

      // The ban signed them out, and they can't sign back in.
      expect(await getActiveTestSession(page)).toBe(false);
      expect(await signInStatus(page, freshUser.user)).toBe(403);

      await adminPage.getByRole("button", { name: `Manage ${user.name}` }).click();
      await adminPage.getByRole("menuitem", { name: "Lift ban" }).click();
      const unban = waitForAdminPost(adminPage, user.id, "unban");
      await adminPage.getByRole("dialog", { name: "Lift ban" }).getByRole("button", { name: "Lift ban" }).click();
      expect((await unban).status()).toBe(204);

      await expect(details.getByText(/^Sign-in blocked until/)).toBeHidden();
      expect(await signInStatus(page, freshUser.user)).toBe(200);
    } finally {
      // Leave the user able to sign in, or the fixture can't delete them.
      await adminPage.request.post(`/api/admin/users/${user.id}/unban`);
    }
  });

  test("offers neither signing out nor banning on your own account", async ({ adminPage }) => {
    const admin = { id: await getSessionUserId(adminPage), name: E2E_ADMIN.name };

    await openManageMenu(adminPage, admin);

    await expect(adminPage.getByRole("menuitem")).toHaveText(["Gift a benefit"]);
  });
});
