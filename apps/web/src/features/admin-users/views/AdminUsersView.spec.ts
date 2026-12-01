import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import type { AdminUserList } from "@repo/validation";
import { buildAdminUserDetail, buildAdminUserListItem } from "@/test/admin-user-factories.ts";
import { httpError, mockAdminUsersApi } from "@/test/admin-users-api-mock.ts";
import { renderAdminUsersAt } from "@/test/renderAdminUsers.ts";

/**
 * The list page against the real queries and route tree: what it asks the API
 * for (filters, sort, page), the states it renders, and how opening a user puts
 * the details in a rail on desktop and replaces the list on phones. The detail
 * content itself is AdminUserDetailView.spec.ts's.
 */

afterEach(() => vi.restoreAllMocks());

const PLANS = [
  { code: "FREE", name: "Free" },
  { code: "PRO", name: "Pro" },
];

function listOf(names: string[], total = names.length): AdminUserList {
  return { items: names.map((name, i) => buildAdminUserListItem({ id: `user-${i}`, name })), total, plans: PLANS };
}

/** The params of the latest `/admin/users` request. */
function lastListParams(get: ReturnType<typeof mockAdminUsersApi>) {
  const calls = get.mock.calls.filter(([url]) => url === "/admin/users");
  return (calls[calls.length - 1]?.[1] as { params?: Record<string, unknown> } | undefined)?.params;
}

describe("AdminUsersView", () => {
  describe("desktop", () => {
    beforeEach(async () => {
      await page.viewport(1280, 900);
    });

    test("lists the users the API returns", async () => {
      mockAdminUsersApi({ list: listOf(["Ada Lovelace", "Grace Hopper"]) });
      const { screen } = await renderAdminUsersAt("/admin/users");

      await expect.element(screen.getByRole("heading", { name: "Users" })).toBeVisible();
      await expect.element(screen.getByRole("table")).toBeVisible();
      await expect.element(screen.getByRole("link", { name: "Open Ada Lovelace" })).toBeVisible();
      await expect.element(screen.getByRole("link", { name: "Open Grace Hopper" })).toBeVisible();
      await expect.element(screen.getByText("1–2 of 2")).toBeVisible();
    });

    test("asks for the most recently active users first, one page at a time", async () => {
      const get = mockAdminUsersApi({ list: listOf(["Ada Lovelace"]) });
      await renderAdminUsersAt("/admin/users");

      await vi.waitFor(() =>
        expect(lastListParams(get)).toEqual({
          q: undefined,
          plan: undefined,
          sort: "lastActiveAt",
          dir: "desc",
          page: 1,
          pageSize: 25,
        }),
      );
    });

    test("shows skeleton rows while the first page loads", async () => {
      mockAdminUsersApi({ list: new Promise<never>(() => {}) });
      const { screen } = await renderAdminUsersAt("/admin/users");

      await expect.element(screen.getByText("Loading users")).toBeInTheDocument();
      await expect.element(screen.getByRole("table")).not.toBeInTheDocument();
    });

    test("offers a retry when the list fails to load", async () => {
      const get = mockAdminUsersApi({ list: httpError(500) });
      const { screen } = await renderAdminUsersAt("/admin/users");

      await expect.element(screen.getByText("Couldn't load users")).toBeVisible();

      get.mockResolvedValue({ data: listOf(["Ada Lovelace"]) });
      await screen.getByRole("button", { name: "Retry" }).click();

      await expect.element(screen.getByRole("link", { name: "Open Ada Lovelace" })).toBeVisible();
    });

    test("sends the search to the API, debounced", async () => {
      const get = mockAdminUsersApi({ list: listOf(["Ada Lovelace"]) });
      const { screen } = await renderAdminUsersAt("/admin/users");
      await expect.element(screen.getByRole("link", { name: "Open Ada Lovelace" })).toBeVisible();

      await screen.getByRole("textbox", { name: "Search users by name or email" }).fill("  ada ");

      // Trimmed, and one request for the settled value rather than one per keystroke.
      await vi.waitFor(() => expect(lastListParams(get)).toMatchObject({ q: "ada", page: 1 }));
    });

    test("offers to clear the search when nothing matches", async () => {
      const get = mockAdminUsersApi({ list: listOf(["Ada Lovelace"]) });
      const { screen } = await renderAdminUsersAt("/admin/users");
      await expect.element(screen.getByRole("link", { name: "Open Ada Lovelace" })).toBeVisible();

      get.mockResolvedValue({ data: listOf([]) });
      const search = screen.getByRole("textbox", { name: "Search users by name or email" });
      await search.fill("nobody");

      await expect.element(screen.getByText("No users match")).toBeVisible();

      get.mockResolvedValue({ data: listOf(["Ada Lovelace"]) });
      await screen.getByRole("button", { name: "Clear filters" }).click();

      await expect.element(search).toHaveValue("");
      await expect.element(screen.getByRole("link", { name: "Open Ada Lovelace" })).toBeVisible();
    });

    test("sorts from the column headers, flipping direction on a second click", async () => {
      const get = mockAdminUsersApi({ list: listOf(["Ada Lovelace"]) });
      const { screen } = await renderAdminUsersAt("/admin/users");

      const lastActive = screen.getByRole("columnheader", { name: "Last active" });
      await expect.element(lastActive).toHaveAttribute("aria-sort", "descending");

      // Names start A→Z.
      await screen.getByRole("button", { name: "User" }).click();
      await vi.waitFor(() => expect(lastListParams(get)).toMatchObject({ sort: "name", dir: "asc" }));
      await expect
        .element(screen.getByRole("columnheader", { name: "User" }))
        .toHaveAttribute("aria-sort", "ascending");
      await expect.element(lastActive).not.toHaveAttribute("aria-sort");

      await screen.getByRole("button", { name: "User" }).click();
      await vi.waitFor(() => expect(lastListParams(get)).toMatchObject({ sort: "name", dir: "desc" }));

      // Every other column starts with the most/newest first.
      await screen.getByRole("button", { name: "Joined" }).click();
      await vi.waitFor(() => expect(lastListParams(get)).toMatchObject({ sort: "createdAt", dir: "desc" }));
    });

    test("pages through results, and a new sort starts back at page one", async () => {
      const get = mockAdminUsersApi({ list: listOf(["Ada Lovelace"], 60) });
      const { screen } = await renderAdminUsersAt("/admin/users");

      await screen.getByRole("button", { name: "Page 2" }).click();
      await vi.waitFor(() => expect(lastListParams(get)).toMatchObject({ page: 2 }));
      await expect.element(screen.getByText("26–26 of 60")).toBeVisible();

      await screen.getByRole("button", { name: "Joined" }).click();
      await vi.waitFor(() => expect(lastListParams(get)).toMatchObject({ sort: "createdAt", page: 1 }));
    });

    test("hides the pagination when everything fits on one page", async () => {
      mockAdminUsersApi({ list: listOf(["Ada Lovelace"]) });
      const { screen } = await renderAdminUsersAt("/admin/users");

      await expect.element(screen.getByText("1–1 of 1")).toBeVisible();
      await expect.element(screen.getByRole("button", { name: "Page 1" })).not.toBeInTheDocument();
    });

    test("opens a user in a rail beside the list", async () => {
      mockAdminUsersApi({
        list: listOf(["Ada Lovelace", "Grace Hopper"]),
        detail: (id) => buildAdminUserDetail({ id, name: "Ada Lovelace", email: "ada@example.com" }),
      });
      const { screen, router } = await renderAdminUsersAt("/admin/users");

      await screen.getByRole("link", { name: "Open Ada Lovelace" }).click();

      await expect.poll(() => router.currentRoute.value.fullPath).toBe("/admin/users/user-0");
      const rail = screen.getByRole("complementary", { name: "User details" });
      await expect.element(rail.getByRole("heading", { name: "Ada Lovelace" })).toBeVisible();
      // The list stays, with the open row marked and the wide columns folded away.
      await expect
        .element(screen.getByRole("link", { name: "Open Ada Lovelace" }))
        .toHaveAttribute("aria-current", "page");
      await expect.element(screen.getByRole("link", { name: "Open Grace Hopper" })).not.toHaveAttribute("aria-current");
      await expect.element(screen.getByRole("columnheader", { name: "Vehicles" })).not.toBeInTheDocument();
      await expect.element(screen.getByRole("columnheader", { name: "Joined" })).not.toBeInTheDocument();
    });

    test("moves focus into the rail when a user opens", async () => {
      mockAdminUsersApi({ list: listOf(["Ada Lovelace"]), detail: (id) => buildAdminUserDetail({ id }) });
      const { screen } = await renderAdminUsersAt("/admin/users/user-0");

      const rail = screen.getByRole("complementary", { name: "User details" });
      await expect.poll(() => rail.element().contains(document.activeElement)).toBe(true);
    });

    test("closes the rail from its close button", async () => {
      mockAdminUsersApi({ list: listOf(["Ada Lovelace"]), detail: (id) => buildAdminUserDetail({ id }) });
      const { screen, router } = await renderAdminUsersAt("/admin/users/user-0");

      await screen.getByRole("button", { name: "Close user details" }).click();

      await expect.poll(() => router.currentRoute.value.name).toBe("admin-users");
      await expect.element(screen.getByRole("complementary", { name: "User details" })).not.toBeInTheDocument();
      await expect.element(screen.getByRole("columnheader", { name: "Joined" })).toBeVisible();
    });

    test("closes the rail on Escape", async () => {
      mockAdminUsersApi({ list: listOf(["Ada Lovelace"]), detail: (id) => buildAdminUserDetail({ id }) });
      const { screen, router } = await renderAdminUsersAt("/admin/users/user-0");
      await expect.element(screen.getByRole("complementary", { name: "User details" })).toBeVisible();

      await userEvent.keyboard("{Escape}");

      await expect.poll(() => router.currentRoute.value.name).toBe("admin-users");
    });
  });

  describe("mobile", () => {
    // The viewport outlives a test, so set the phone size back after the desktop block.
    beforeEach(async () => {
      await page.viewport(414, 896);
    });

    test("lists users as tappable rows instead of a table", async () => {
      mockAdminUsersApi({ list: listOf(["Ada Lovelace"]) });
      const { screen } = await renderAdminUsersAt("/admin/users");

      await expect.element(screen.getByRole("link", { name: "Open Ada Lovelace" })).toBeVisible();
      await expect.element(screen.getByRole("table")).not.toBeInTheDocument();
      // The admin header carries the title on phones.
      await expect.element(screen.getByRole("heading", { name: "Users" })).not.toBeInTheDocument();
    });

    test("opens a user as a page of its own, in place of the list", async () => {
      mockAdminUsersApi({
        list: listOf(["Ada Lovelace", "Grace Hopper"]),
        detail: (id) => buildAdminUserDetail({ id, name: "Ada Lovelace" }),
      });
      const { screen } = await renderAdminUsersAt("/admin/users");

      await screen.getByRole("link", { name: "Open Ada Lovelace" }).click();

      await expect.element(screen.getByRole("heading", { name: "Ada Lovelace" })).toBeVisible();
      await expect.element(screen.getByRole("link", { name: "Open Grace Hopper" })).not.toBeInTheDocument();
      // No rail chrome: the header's back button closes it on phones.
      await expect.element(screen.getByRole("button", { name: "Close user details" })).not.toBeInTheDocument();
    });

    test("leaves Escape alone, since there is no rail to close", async () => {
      mockAdminUsersApi({ list: listOf(["Ada Lovelace"]), detail: (id) => buildAdminUserDetail({ id }) });
      const { screen, router } = await renderAdminUsersAt("/admin/users/user-0");
      await expect.element(screen.getByRole("heading", { name: "Test User" })).toBeVisible();

      await userEvent.keyboard("{Escape}");

      expect(router.currentRoute.value.name).toBe("admin-user");
    });
  });
});
