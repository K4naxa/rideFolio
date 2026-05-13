import { test as setup } from "@playwright/test";
import path from "path";
import { completeOnboarding } from "./helpers/onboarding";
import { registerAndVerify } from "./helpers/users";

export const STORAGE_STATE = path.join(import.meta.dirname, ".output/.auth/user.json");

setup("create onboarded user and persist session", async ({ page }) => {
  await registerAndVerify(page);
  await completeOnboarding(page);

  await page.waitForURL("/dashboard");

  await page.context().storageState({ path: STORAGE_STATE });
});
