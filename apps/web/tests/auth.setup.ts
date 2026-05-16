import { test as setup } from "@playwright/test";
import path from "path";
import { completeOnboarding } from "./helpers/onboarding";
import { createSharedTestUser, loginSharedTestUser } from "./helpers/users";
import fs from "fs";

export const STORAGE_STATE = path.join(import.meta.dirname, ".output/.auth/user.json");

setup("create onboarded user and persist session", async ({ browser }) => {
  // 1. If a stored state file exists, build a fresh context FROM it and ask
  //    the API whether those cookies still represent a live session.
  //    The default `page` fixture would not have these cookies loaded.
  if (fs.existsSync(STORAGE_STATE)) {
    // 1a. Try the cached session first. Wrapped because a corrupt/empty
    //     storage file makes `newContext` throw, and we'd rather fall
    //     through to re-login than fail the whole setup.
    try {
      const context = await browser.newContext({ storageState: STORAGE_STATE });
      const res = await context.request.get("/api/auth/get-session");
      // Better Auth returns 200 with `null` body when unauthenticated, so check
      // the parsed body for an actual user — `res.ok()` alone is not enough.
      const session = (await res.json().catch(() => null)) as { user?: unknown } | null;
      await context.close();

      if (session?.user) {
        return;
      }
    } catch (error) {
      console.error("Error loading stored session — storage file may be corrupt:", error);
    }

    // 1b. Cached session is stale or unusable — try to re-login the shared user.
    const page = await browser.newPage();
    try {
      await loginSharedTestUser(page);
      await page.context().storageState({ path: STORAGE_STATE });
      return;
    } catch (error) {
      console.error("Error logging in shared test user:", error);
      // Fall through to create the shared test user from scratch.
    } finally {
      await page.close();
    }
  }

  // 2. No valid session — create the shared test user from scratch.
  const page = await browser.newPage();
  await createSharedTestUser(page);
  await completeOnboarding(page);
  await page.waitForURL("/dashboard");
  await page.context().storageState({ path: STORAGE_STATE });
  await page.close();
});
