import { afterEach, describe, expect, test, vi } from "vitest";
import type { AdminUserDetail } from "@repo/validation";
import { buildAdminUserDetail, buildAdminUserVehicle } from "@/test/admin-user-factories.ts";
import { httpError, mockAdminUsersApi } from "@/test/admin-users-api-mock.ts";
import { renderAdminUsersAt } from "@/test/renderAdminUsers.ts";

/**
 * One user's details, reached at `/admin/users/:userId` through the real route
 * tree. Runs at the default phone viewport, where the details are the whole page,
 * so nothing from the list competes for the same text. The desktop rail chrome
 * (close button, Escape, focus) is AdminUsersView.spec.ts's.
 */

afterEach(() => vi.restoreAllMocks());

function renderUser(detail: AdminUserDetail | Error | Promise<never>, userId = "user-1") {
  const get = mockAdminUsersApi({ detail });
  return renderAdminUsersAt(`/admin/users/${encodeURIComponent(userId)}`).then((rendered) => ({ ...rendered, get }));
}

describe("AdminUserDetailView", () => {
  describe("loading and errors", () => {
    test("asks the API for the user in the route, encoding the id", async () => {
      const { get } = await renderUser(buildAdminUserDetail(), "user 1");

      await vi.waitFor(() => expect(get).toHaveBeenCalledWith("/admin/users/user%201", undefined));
    });

    test("shows a skeleton while the user loads", async () => {
      const { screen } = await renderUser(new Promise<never>(() => {}));

      await expect.element(screen.getByText("Loading user")).toBeInTheDocument();
    });

    test.each([404, 400])(
      "says the user is gone when the API answers %i, and leads back to the list",
      async (status) => {
        const { screen, router } = await renderUser(httpError(status));

        await expect.element(screen.getByText("User not found")).toBeVisible();

        await screen.getByRole("button", { name: "Back to users" }).click();

        await expect.poll(() => router.currentRoute.value.name).toBe("admin-users");
      },
    );

    test("offers a retry when the user fails to load for any other reason", async () => {
      const { screen, get } = await renderUser(httpError(500));

      await expect.element(screen.getByText("Couldn't load this user")).toBeVisible();

      get.mockResolvedValue({ data: buildAdminUserDetail({ name: "Ada Lovelace" }) });
      await screen.getByRole("button", { name: "Retry" }).click();

      await expect.element(screen.getByRole("heading", { name: "Ada Lovelace" })).toBeVisible();
    });

    test("follows the route to another user", async () => {
      const get = mockAdminUsersApi({ detail: (id) => buildAdminUserDetail({ id, name: `Name of ${id}` }) });
      const { screen, router } = await renderAdminUsersAt("/admin/users/user-1");
      await expect.element(screen.getByRole("heading", { name: "Name of user-1" })).toBeVisible();

      await router.push("/admin/users/user-2");

      await expect.element(screen.getByRole("heading", { name: "Name of user-2" })).toBeVisible();
      expect(get).toHaveBeenCalledWith("/admin/users/user-2", undefined);
    });
  });

  describe("identity and account", () => {
    test("shows who the user is and which plan they are on", async () => {
      const { screen } = await renderUser(
        buildAdminUserDetail({
          name: "Ada Lovelace",
          email: "ada@example.com",
          role: "admin",
          plan: { code: "PRO", name: "Pro" },
        }),
      );

      await expect.element(screen.getByRole("heading", { name: "Ada Lovelace" })).toBeVisible();
      await expect.element(screen.getByText("ada@example.com")).toBeVisible();
      await expect.element(screen.getByText("Pro plan")).toBeVisible();
      await expect.element(screen.getByText("Admin", { exact: true })).toBeVisible();
    });

    test("leaves out the admin and banned tags for an ordinary account", async () => {
      const { screen } = await renderUser(buildAdminUserDetail({ name: "Ada Lovelace" }));

      await expect.element(screen.getByRole("heading", { name: "Ada Lovelace" })).toBeVisible();
      await expect.element(screen.getByText("Admin", { exact: true })).not.toBeInTheDocument();
      await expect.element(screen.getByText("Banned", { exact: true })).not.toBeInTheDocument();
    });

    test("lists when they joined, their last visit and their email status", async () => {
      const { screen } = await renderUser(
        buildAdminUserDetail({
          createdAt: new Date("2026-01-15T10:00:00Z"),
          lastActiveAt: null,
          emailVerified: false,
        }),
      );

      await expect.element(screen.getByText("15 Jan 2026")).toBeVisible();
      await expect.element(screen.getByText("Never")).toBeVisible();
      await expect.element(screen.getByText("Not verified")).toBeVisible();
    });

    test("marks a verified email as verified", async () => {
      const { screen } = await renderUser(buildAdminUserDetail({ emailVerified: true }));

      await expect.element(screen.getByText("Verified", { exact: true })).toBeVisible();
      await expect.element(screen.getByText("Not verified")).not.toBeInTheDocument();
    });

    test("spells out a temporary ban and its reason", async () => {
      const { screen } = await renderUser(
        buildAdminUserDetail({ banned: true, banExpires: new Date("2027-03-01T12:00:00Z"), banReason: "Spam" }),
      );

      await expect.element(screen.getByText("Banned", { exact: true })).toBeVisible();
      await expect.element(screen.getByText("Sign-in blocked until 1 Mar 2027")).toBeVisible();
      await expect.element(screen.getByText("Reason: Spam")).toBeVisible();
    });

    test("calls a ban with no end date permanent", async () => {
      const { screen } = await renderUser(buildAdminUserDetail({ banned: true, banExpires: null, banReason: null }));

      await expect.element(screen.getByText("Sign-in blocked permanently")).toBeVisible();
      await expect.element(screen.getByText(/^Reason:/)).not.toBeInTheDocument();
    });
  });

  describe("activity", () => {
    test("sums the twelve weeks of logs and calls out the latest one", async () => {
      const { screen } = await renderUser(buildAdminUserDetail({ weeklyLogs: [1, 0, 0, 2, 0, 0, 0, 3, 0, 0, 0, 4] }));

      await expect.element(screen.getByText("10 logs in 12 weeks")).toBeVisible();
      await expect.element(screen.getByText("4 this week")).toBeVisible();
      await expect
        .element(
          screen.getByRole("img", { name: "10 refills and services over the last 12 weeks, most recent on the right" }),
        )
        .toBeVisible();
    });

    test("counts everything they have logged", async () => {
      const { screen } = await renderUser(
        buildAdminUserDetail({ totals: { refills: 41, services: 7, notes: 3, todos: 12 } }),
      );

      for (const [label, value] of [
        ["Refills", "41"],
        ["Services", "7"],
        ["Notes", "3"],
        ["To-dos", "12"],
      ]) {
        const term = screen.getByRole("term").filter({ hasText: label });
        await expect.element(term).toBeVisible();
        await expect.element(term.element().nextElementSibling as HTMLElement).toHaveTextContent(value!);
      }
    });
  });

  describe("vehicles", () => {
    test("lists each vehicle with what identifies it and how much was logged on it", async () => {
      const { screen } = await renderUser(
        buildAdminUserDetail({
          vehicles: [
            buildAdminUserVehicle({
              name: "Weekend car",
              year: 2019,
              make: "Toyota",
              model: "Corolla",
              odometer: 12_345.6,
              odometerType: "KILOMETER",
              refills: 14,
              services: 2,
              shared: true,
            }),
            buildAdminUserVehicle({ name: "Old John Deere", make: "John Deere" }),
          ],
        }),
      );

      await expect.element(screen.getByText("Vehicles · 2")).toBeVisible();

      const car = screen.getByRole("listitem").filter({ hasText: "Weekend car" });
      await expect.element(car.getByText("2019 · Toyota Corolla · 12,346 km")).toBeVisible();
      await expect.element(car.getByText("14 refills")).toBeVisible();
      await expect.element(car.getByText("2 services")).toBeVisible();
      await expect.element(car.getByLabelText("Shared")).toBeInTheDocument();

      // The make is already in the name, so it isn't repeated; nothing else is known.
      const tractor = screen.getByRole("listitem").filter({ hasText: "Old John Deere" });
      await expect.element(tractor.getByText("—")).toBeVisible();
      await expect.element(tractor.getByLabelText("Shared")).not.toBeInTheDocument();
    });

    test("says so when they have no vehicles", async () => {
      const { screen } = await renderUser(buildAdminUserDetail({ vehicles: [] }));

      await expect.element(screen.getByText("Vehicles · 0")).toBeVisible();
      await expect.element(screen.getByText("No vehicles added yet.")).toBeVisible();
    });
  });

  describe("plan and limits", () => {
    const entitlements = (values: Partial<AdminUserDetail["entitlements"]>) => ({
      ...buildAdminUserDetail().entitlements,
      ...values,
    });

    // UProgress puts `aria-label` on its wrapper, not on the progressbar inside it, so meters are found by that label.
    const meter = (screen: Awaited<ReturnType<typeof renderUser>>["screen"], label: string | RegExp) =>
      screen.getByLabelText(label).getByRole("progressbar");

    test("measures vehicles and storage against the plan's limits", async () => {
      const { screen } = await renderUser(
        buildAdminUserDetail({
          entitlements: entitlements({
            usedVehicles: 1,
            maxVehicles: 2,
            usedFileStorageBytes: 512 * 1024 ** 2,
            maxFileStorageBytes: 1024 ** 3,
          }),
        }),
      );

      await expect.element(meter(screen, "1 of 2 vehicles used")).toBeVisible();
      await expect.element(screen.getByText("512 MB of 1 GB")).toBeVisible();
      await expect.element(meter(screen, "Storage 50% used")).toBeVisible();
    });

    test("shows storage as not included when the plan has none", async () => {
      const { screen } = await renderUser(
        buildAdminUserDetail({ entitlements: entitlements({ maxFileStorageBytes: 0 }) }),
      );

      await expect.element(screen.getByText("Not on this plan")).toBeVisible();
      await expect.element(meter(screen, /^Storage/)).not.toBeInTheDocument();
    });

    test("shows unlimited limits without a meter", async () => {
      const { screen } = await renderUser(
        buildAdminUserDetail({
          entitlements: entitlements({ usedVehicles: 5, maxVehicles: -1, maxFileStorageBytes: -1 }),
        }),
      );

      await expect.element(screen.getByText("of unlimited").first()).toBeVisible();
      await expect.element(screen.getByRole("progressbar")).not.toBeInTheDocument();
    });

    test("still reads correctly when the user is over their vehicle limit", async () => {
      const { screen } = await renderUser(
        buildAdminUserDetail({ entitlements: entitlements({ usedVehicles: 3, maxVehicles: 2 }) }),
      );

      // The meter caps at full rather than overflowing; the label keeps the real count.
      await expect.element(meter(screen, "3 of 2 vehicles used")).toHaveAttribute("aria-valuenow", "100");
    });
  });
});
