import { expect, type Page } from "@playwright/test";

import { FRONTEND_URL } from "../../playwright.config";

export async function getSessionUserId(page: Page): Promise<string> {
  const res = await page.context().request.get("/api/auth/get-session", { headers: { origin: FRONTEND_URL } });
  const session = (await res.json()) as { user: { id: string } };
  return session.user.id;
}

// Opens a user's details the way an admin lands on them, then their ⋯ menu.
export async function openManageMenu(adminPage: Page, user: { id: string; name: string }) {
  await adminPage.goto(`/admin/users/${user.id}`);
  await expect(adminPage.getByRole("heading", { name: user.name })).toBeVisible();
  await adminPage.getByRole("button", { name: `Manage ${user.name}` }).click();
  await expect(adminPage.getByRole("menu")).toBeVisible();
}

export function waitForAdminPost(page: Page, userId: string, action: string) {
  return page.waitForResponse(
    (res) => res.url().endsWith(`/api/admin/users/${userId}/${action}`) && res.request().method() === "POST",
  );
}

// Sign-in as the API sees it, without throwing: a banned user is refused.
export async function signInStatus(page: Page, credentials: { email: string; password: string }) {
  const res = await page.context().request.post("/api/auth/sign-in/email", {
    headers: { origin: FRONTEND_URL, "content-type": "application/json" },
    data: credentials,
  });
  return res.status();
}
