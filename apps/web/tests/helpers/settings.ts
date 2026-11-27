import type { Page } from "@playwright/test";

import { FRONTEND_URL } from "../../playwright.config";

// Opens a settings form the way a user does: load its section, then follow the
// section's link to the form. The rows carry no labels of their own and the
// Security section has two "Change" links, so the link is found by its href.
export async function openSettingsForm(page: Page, sectionPath: string, formPath: string) {
  await page.goto(`/settings/${sectionPath}`);
  await page.locator(`a[href="/settings/${sectionPath}/${formPath}"]`).click();
}

// On desktop a settings form is a dialog over its section, named by the form's title.
export function settingsFormDialog(page: Page, title: string) {
  return page.getByRole("dialog", { name: title });
}

export function waitForAuthPost(page: Page, path: string) {
  return page.waitForResponse((res) => res.url().includes(`/api/auth/${path}`) && res.request().method() === "POST");
}

export async function getSessionUser(page: Page): Promise<{ name: string; email: string } | null> {
  const res = await page.context().request.get("/api/auth/get-session", { headers: { origin: FRONTEND_URL } });
  const session = (await res.json().catch(() => null)) as { user?: { name: string; email: string } } | null;
  return session?.user ?? null;
}
