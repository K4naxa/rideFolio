import type { Page } from "@playwright/test";

import { loginToTestUser } from "../helpers/auth-api";
import { E2E_ADMIN, FRONTEND_URL } from "../../playwright.config";
import { test as freshUserTest } from "./freshUserFixture";

export * from "@playwright/test";

/*
  Two people at once: `page` is a fresh, signed-in user (freshUserFixture), and
  `adminPage` is the seeded admin in a browser context of its own, so the
  admin can act on the user and the test can check what the user sees.
*/
export const test = freshUserTest.extend<{ adminPage: Page }>({
  adminPage: async ({ browser }, use) => {
    const context = await browser.newContext({ baseURL: FRONTEND_URL, storageState: { cookies: [], origins: [] } });
    const adminPage = await context.newPage();
    await loginToTestUser(adminPage, E2E_ADMIN);
    await use(adminPage);
    await context.close();
  },
});
