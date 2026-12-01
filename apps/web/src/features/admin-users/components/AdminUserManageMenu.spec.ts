import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import type { AdminUserDetail } from "@repo/validation";
import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/queries/queryKeys.ts";
import { renderWithApp } from "@/test/renderWithApp.ts";
import { buildAdminUserDetail } from "@/test/admin-user-factories.ts";
import { httpError } from "@/test/admin-users-api-mock.ts";
import AdminUserManageMenu from "./AdminUserManageMenu.vue";

/**
 * The ⋯ menu on a user's details: which actions it offers for whom, where the
 * forms open, and the two yes/no actions it runs itself. The forms are
 * AdminUserGiftView.spec.ts's and AdminUserBanView.spec.ts's.
 */

const { ADMIN_ID } = vi.hoisted(() => ({ ADMIN_ID: "admin-1" }));

/*
  The signed-in admin, so the menu can tell their own account apart. Better
  Auth's client is a Proxy that vi.spyOn can't patch, so the module is mocked
  with a proxy of its own that answers `useSession` and forwards the rest.
*/
vi.mock("@/lib/authClient.ts", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/authClient.ts")>();
  const { ref } = await import("vue");
  const session = ref({ data: { user: { id: ADMIN_ID } } });
  return {
    ...original,
    authClient: new Proxy(original.authClient, {
      get: (target, key) => (key === "useSession" ? () => session : Reflect.get(target, key)),
    }),
  };
});

afterEach(() => vi.restoreAllMocks());

function renderMenu(values?: Partial<AdminUserDetail>) {
  const user = buildAdminUserDetail({ id: "user-1", name: "Ada Lovelace", email: "ada@example.com", ...values });
  const screen = renderWithApp(AdminUserManageMenu, { props: { user } });
  return { screen, user };
}

describe("AdminUserManageMenu", () => {
  describe("desktop", () => {
    beforeEach(async () => {
      await page.viewport(1280, 900);
    });

    async function openMenu(values?: Partial<AdminUserDetail>) {
      const rendered = renderMenu(values);
      await rendered.screen.getByRole("button", { name: "Manage Ada Lovelace" }).click();
      await expect.element(page.getByRole("menu")).toBeVisible();
      return rendered;
    }

    const menuItems = () =>
      page
        .getByRole("menuitem")
        .elements()
        .map((item) => item.textContent?.trim());

    test("offers gifting, signing out and banning for an ordinary user", async () => {
      await openMenu();

      await expect.element(page.getByRole("menu").getByText("ada@example.com")).toBeVisible();
      expect(menuItems()).toEqual(["Gift a benefit", "Sign out of all devices", "Ban user"]);
    });

    test("offers lifting the ban instead of banning when the user is banned", async () => {
      await openMenu({ banned: true });

      expect(menuItems()).toEqual(["Gift a benefit", "Sign out of all devices", "Lift ban"]);
    });

    test("leaves banning out for another admin", async () => {
      await openMenu({ role: "admin" });

      expect(menuItems()).toEqual(["Gift a benefit", "Sign out of all devices"]);
    });

    test("leaves signing out and banning out on your own account", async () => {
      await openMenu({ id: ADMIN_ID, role: "admin" });

      expect(menuItems()).toEqual(["Gift a benefit"]);
    });

    test.each([
      ["Gift a benefit", "admin-user-gift"],
      ["Ban user", "admin-user-ban"],
    ])("%s opens its form for this user", async (item, routeName) => {
      const { screen } = await openMenu();
      const push = vi.spyOn(screen.router, "push").mockResolvedValue(undefined);

      await page.getByRole("menuitem", { name: item }).click();

      expect(push).toHaveBeenCalledWith({ name: routeName, params: { userId: "user-1" } });
    });

    test("signs the user out everywhere once confirmed, then refreshes the admin user data", async () => {
      const post = vi.spyOn(api, "post").mockResolvedValue({ data: undefined });
      const { screen } = await openMenu();
      const invalidate = vi.spyOn(screen.queryClient, "invalidateQueries");

      await page.getByRole("menuitem", { name: "Sign out of all devices" }).click();
      const dialog = page.getByRole("dialog", { name: "Sign out of all devices" });
      await expect.element(dialog.getByText(/Ada Lovelace\s+will be signed out on every device/)).toBeVisible();
      expect(post).not.toHaveBeenCalled();

      await dialog.getByRole("button", { name: "Sign out everywhere" }).click();

      expect(post).toHaveBeenCalledWith("/admin/users/user-1/sign-out");
      await expect.element(dialog).not.toBeInTheDocument();
      expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.admin.users.all });
    });

    test("does nothing when signing out is cancelled", async () => {
      const post = vi.spyOn(api, "post");
      await openMenu();

      await page.getByRole("menuitem", { name: "Sign out of all devices" }).click();
      const dialog = page.getByRole("dialog", { name: "Sign out of all devices" });
      await dialog.getByRole("button", { name: "Cancel" }).click();

      await expect.element(dialog).not.toBeInTheDocument();
      expect(post).not.toHaveBeenCalled();
    });

    test("lifts the ban once confirmed", async () => {
      const post = vi.spyOn(api, "post").mockResolvedValue({ data: undefined });
      await openMenu({ banned: true });

      await page.getByRole("menuitem", { name: "Lift ban" }).click();
      const dialog = page.getByRole("dialog", { name: "Lift ban" });
      await expect.element(dialog.getByText(/can sign in again straight away/)).toBeVisible();
      await dialog.getByRole("button", { name: "Lift ban" }).click();

      expect(post).toHaveBeenCalledWith("/admin/users/user-1/unban");
      await expect.element(dialog).not.toBeInTheDocument();
    });

    test("keeps the confirmation open when the action fails, so it can be retried", async () => {
      vi.spyOn(api, "post").mockRejectedValue(httpError(500));
      await openMenu();

      await page.getByRole("menuitem", { name: "Sign out of all devices" }).click();
      const dialog = page.getByRole("dialog", { name: "Sign out of all devices" });
      await dialog.getByRole("button", { name: "Sign out everywhere" }).click();

      await expect.element(dialog.getByRole("button", { name: "Sign out everywhere" })).toBeEnabled();
      await expect.element(dialog).toBeVisible();
    });
  });

  describe("phone", () => {
    // The viewport outlives a test; this is the browser project's default phone size.
    beforeEach(async () => {
      await page.viewport(414, 896);
    });

    test("opens the same actions as a sheet, and confirms in one too", async () => {
      const post = vi.spyOn(api, "post").mockResolvedValue({ data: undefined });
      const { screen } = renderMenu();

      await screen.getByRole("button", { name: "Manage Ada Lovelace" }).click();
      const sheet = page.getByRole("dialog", { name: "Ada Lovelace" });
      await expect.element(sheet.getByRole("button", { name: "Gift a benefit" })).toBeVisible();
      await expect.element(sheet.getByRole("button", { name: "Ban user" })).toBeVisible();

      await sheet.getByRole("button", { name: "Sign out of all devices" }).click();
      await page.getByRole("button", { name: "Sign out everywhere" }).click();

      expect(post).toHaveBeenCalledWith("/admin/users/user-1/sign-out");
    });
  });
});
