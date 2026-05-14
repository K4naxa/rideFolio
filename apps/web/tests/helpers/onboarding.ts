import type { Page } from "@playwright/test";

export async function completeOnboarding(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Skip" }).click();
  await page.waitForURL(/\/dashboard/);
}
