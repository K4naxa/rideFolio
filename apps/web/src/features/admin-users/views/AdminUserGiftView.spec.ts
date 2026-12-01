import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { AxiosError, type AxiosResponse } from "axios";
import type { AdminBenefitCampaign } from "@repo/validation";
import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/queries/queryKeys.ts";
import { renderWithApp } from "@/test/renderWithApp.ts";
import { buildAdminBenefitCampaign, buildAdminUserDetail } from "@/test/admin-user-factories.ts";
import { httpError, mockAdminUsersApi } from "@/test/admin-users-api-mock.ts";
import AdminUserGiftView from "./AdminUserGiftView.vue";

/**
 * Gifting a benefit campaign to a user, against the real queries and form:
 * what the campaigns read like, what can be picked, what is sent, and how
 * the server's refusals land. Desktop, so it renders as a modal.
 */

beforeEach(async () => {
  await page.viewport(1280, 900);
});

afterEach(() => vi.restoreAllMocks());

function renderGift(campaigns: AdminBenefitCampaign[] | Error) {
  const get = mockAdminUsersApi({
    detail: buildAdminUserDetail({ id: "user-1", name: "Ada Lovelace", email: "ada@example.com" }),
    campaigns,
  });
  const screen = renderWithApp(AdminUserGiftView, { props: { userId: "user-1" } });
  return { screen, get, dialog: page.getByRole("dialog", { name: "Gift a benefit" }) };
}

/** A 400 shaped like AppBadRequestException's, as applyServerError reads it. */
function fieldError(field: string, message: string) {
  return new AxiosError("Request failed with status code 400", "ERR_BAD_REQUEST", undefined, undefined, {
    status: 400,
    data: { message, field },
  } as AxiosResponse);
}

const GOODWILL = buildAdminBenefitCampaign({
  id: "goodwill",
  name: "Support goodwill",
  displayName: "A thank-you from rideFolio",
  grants: { extraVehicles: 1, extraFileStorageBytes: 0 },
  grantDurationDays: 30,
});
const GARAGE = buildAdminBenefitCampaign({
  id: "garage",
  name: "Garage club partners",
  displayName: "Garage club member perks",
  grants: { extraVehicles: 3, extraFileStorageBytes: 1024 ** 3 },
  grantDurationDays: null,
});

describe("AdminUserGiftView", () => {
  test("asks for this user's campaigns and names who gets the benefit", async () => {
    const { get, dialog } = renderGift([GOODWILL]);

    await expect.element(dialog.getByText("Ada Lovelace")).toBeVisible();
    await expect.element(dialog.getByText("ada@example.com")).toBeVisible();
    expect(get).toHaveBeenCalledWith("/admin/users/user-1/campaigns", undefined);
  });

  test("describes each campaign by what it grants, how long, and how the user sees it", async () => {
    const { dialog } = renderGift([GOODWILL, GARAGE]);

    await expect.element(dialog.getByRole("radio", { name: /Support goodwill/ })).toBeVisible();
    await expect.element(dialog.getByText("+1 vehicle · 30 days")).toBeVisible();
    await expect.element(dialog.getByText("Shown to them as “A thank-you from rideFolio”")).toBeVisible();
    await expect.element(dialog.getByText("+3 vehicles · +1 GB storage · Permanent")).toBeVisible();
  });

  test("shows a campaign the user already has, but won't let it be picked", async () => {
    const { dialog } = renderGift([buildAdminBenefitCampaign({ ...GOODWILL, held: true }), GARAGE]);

    await expect.element(dialog.getByText("Already given")).toBeVisible();
    await expect.element(dialog.getByRole("radio", { name: /Support goodwill/ })).toBeDisabled();
    await expect.element(dialog.getByRole("radio", { name: /Garage club partners/ })).toBeEnabled();
  });

  test("disables gifting when the user already has every campaign", async () => {
    const { dialog } = renderGift([buildAdminBenefitCampaign({ held: true })]);

    await expect.element(dialog.getByRole("button", { name: "Gift benefit" })).toBeDisabled();
  });

  test("asks for a pick before sending anything", async () => {
    const post = vi.spyOn(api, "post");
    const { dialog } = renderGift([GOODWILL]);

    await dialog.getByRole("button", { name: "Gift benefit" }).click();

    await expect.element(dialog.getByText("Pick a benefit")).toBeVisible();
    expect(post).not.toHaveBeenCalled();
  });

  test("gifts the picked campaign, refreshes the user and closes", async () => {
    const post = vi.spyOn(api, "post").mockResolvedValue({ data: undefined });
    const { screen, dialog } = renderGift([GOODWILL, GARAGE]);
    const invalidate = vi.spyOn(screen.queryClient, "invalidateQueries");
    const replace = vi.spyOn(screen.router, "replace");

    await dialog.getByRole("radio", { name: /Garage club partners/ }).click();
    await dialog.getByRole("button", { name: "Gift benefit" }).click();

    await vi.waitFor(() => expect(post).toHaveBeenCalledWith("/admin/users/user-1/grants", { campaignId: "garage" }));
    await vi.waitFor(() => expect(replace).toHaveBeenCalled());
    expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.admin.users.all });
  });

  test("shows the server's refusal on the field and stays open", async () => {
    vi.spyOn(api, "post").mockRejectedValue(fieldError("campaignId", "They already have this benefit."));
    const { screen, dialog } = renderGift([GOODWILL]);
    const replace = vi.spyOn(screen.router, "replace");

    await dialog.getByRole("radio", { name: /Support goodwill/ }).click();
    await dialog.getByRole("button", { name: "Gift benefit" }).click();

    await expect.element(dialog.getByText("They already have this benefit.")).toBeVisible();
    expect(replace).not.toHaveBeenCalled();
  });

  test("says so when no campaign is running", async () => {
    const { dialog } = renderGift([]);

    await expect.element(dialog.getByText("No active campaigns")).toBeVisible();
    await expect.element(dialog.getByRole("button", { name: "Gift benefit" })).not.toBeInTheDocument();
  });

  test("offers a retry when the campaigns fail to load", async () => {
    const { dialog } = renderGift(httpError(500));

    await expect.element(dialog.getByText("Couldn't load campaigns")).toBeVisible();
    await expect.element(dialog.getByRole("button", { name: "Retry" })).toBeVisible();
  });
});
