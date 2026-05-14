import { test as setup } from "@playwright/test";
import path from "path";
import { completeOnboarding } from "./helpers/onboarding";
import { createSharedTestUser } from "./helpers/users";
import fs from "fs";

export const STORAGE_STATE = path.join(import.meta.dirname, ".output/.auth/user.json");

setup("create onboarded user and persist session", async ({ page }) => {
  // Check if we have a user session already.
  if (fs.existsSync(STORAGE_STATE)) {
    // Validate the session.
    const res = await page.context().request.get("/api/auth/get-session", {});
    if (res.ok()) {
      // valid session found > redirect to dashboard and return
      return;
    }
  }

  // Create a new user.
  await createSharedTestUser(page);
  await completeOnboarding(page);

  await page.waitForURL("/dashboard");

  await page.context().storageState({ path: STORAGE_STATE });
});
