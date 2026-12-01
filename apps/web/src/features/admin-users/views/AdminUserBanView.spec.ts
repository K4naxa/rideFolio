import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { AxiosError, type AxiosResponse } from "axios";
import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/queries/queryKeys.ts";
import { renderWithApp } from "@/test/renderWithApp.ts";
import { buildAdminUserDetail } from "@/test/admin-user-factories.ts";
import { mockAdminUsersApi } from "@/test/admin-users-api-mock.ts";
import AdminUserBanView from "./AdminUserBanView.vue";

/**
 * Banning a user, against the real form: the length and reason it asks for,
 * what it sends, and how the server's refusals land. Desktop, so it renders
 * as a modal.
 */

beforeEach(async () => {
  await page.viewport(1280, 900);
});

afterEach(() => vi.restoreAllMocks());

function renderBan() {
  mockAdminUsersApi({ detail: buildAdminUserDetail({ id: "user-1", name: "Ada Lovelace", email: "ada@example.com" }) });
  const screen = renderWithApp(AdminUserBanView, { props: { userId: "user-1" } });
  return { screen, dialog: page.getByRole("dialog", { name: "Ban user" }) };
}

const reason = () => page.getByRole("dialog", { name: "Ban user" }).getByRole("textbox", { name: /^Reason/ });

describe("AdminUserBanView", () => {
  test("names who is being banned and says what a ban does", async () => {
    const { dialog } = renderBan();

    await expect.element(dialog.getByText("Ada Lovelace")).toBeVisible();
    await expect.element(dialog.getByText("ada@example.com")).toBeVisible();
    await expect.element(dialog.getByText(/signed out everywhere and can't sign in until the ban ends/)).toBeVisible();
    await expect.element(dialog.getByText("Only admins see this. The user gets a generic message.")).toBeVisible();
  });

  test("offers four lengths and starts on 7 days", async () => {
    const { dialog } = renderBan();

    const lengths = dialog.getByRole("radio");
    await expect.element(lengths.first()).toBeInTheDocument();
    expect(lengths.elements().map((radio) => radio.getAttribute("aria-label"))).toEqual([
      "1 day",
      "7 days",
      "30 days",
      "Permanent",
    ]);
    await expect.element(dialog.getByRole("radio", { name: "7 days" })).toBeChecked();
  });

  test("asks for a reason before sending anything", async () => {
    const post = vi.spyOn(api, "post");
    const { dialog } = renderBan();

    await reason().fill("x");
    await dialog.getByRole("button", { name: "Ban user" }).click();

    await expect.element(dialog.getByText("Add a short reason")).toBeVisible();
    expect(post).not.toHaveBeenCalled();
  });

  test("bans for the picked length with the trimmed reason, refreshes the user and closes", async () => {
    const post = vi.spyOn(api, "post").mockResolvedValue({ data: undefined });
    const { screen, dialog } = renderBan();
    const invalidate = vi.spyOn(screen.queryClient, "invalidateQueries");
    const replace = vi.spyOn(screen.router, "replace");

    await dialog.getByText("Permanent", { exact: true }).click();
    await reason().fill("  Spam in shared notes  ");
    await dialog.getByRole("button", { name: "Ban user" }).click();

    await vi.waitFor(() =>
      expect(post).toHaveBeenCalledWith("/admin/users/user-1/ban", {
        duration: "permanent",
        reason: "Spam in shared notes",
      }),
    );
    await vi.waitFor(() => expect(replace).toHaveBeenCalled());
    expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.admin.users.all });
  });

  test("shows the server's refusal above the form and stays open", async () => {
    vi.spyOn(api, "post").mockRejectedValue(
      new AxiosError("Request failed with status code 400", "ERR_BAD_REQUEST", undefined, undefined, {
        status: 400,
        data: { message: "Admins can't be banned." },
      } as AxiosResponse),
    );
    const { screen, dialog } = renderBan();
    const replace = vi.spyOn(screen.router, "replace");

    await reason().fill("Testing the guard");
    await dialog.getByRole("button", { name: "Ban user" }).click();

    await expect.element(dialog.getByRole("alert")).toHaveTextContent("Admins can't be banned.");
    expect(replace).not.toHaveBeenCalled();
  });
});
