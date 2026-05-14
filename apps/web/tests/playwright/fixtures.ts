import { type BrowserContext, test as baseTest } from "@playwright/test";

import { completeOnboarding } from "../helpers/onboarding";
import { deleteTestUser, registerAndVerify } from "../helpers/users";

type StorageState = Awaited<ReturnType<BrowserContext["storageState"]>>;

export * from "@playwright/test";
export const test = baseTest.extend<object, { workerStorageState: StorageState }>({
  // Override the built-in option so `page` uses our per-worker file
  storageState: ({ workerStorageState }, use) => use(workerStorageState),

  // Authenticate once per worker with a worker-scoped fixture.
  workerStorageState: [
    async ({ browser }, use) => {
      // create new page instance
      const page = await browser.newPage({ storageState: undefined, baseURL: "http://localhost:5173" });

      // get fresh user
      await registerAndVerify(page);
      await completeOnboarding(page);

      // give the page a unique storage state with the user's credentials'
      const state = await page.context().storageState();
      console.log("worker going to be used");

      await use(state);
      console.log("workerStorageState used");

      // Clean up user
      await deleteTestUser(page);
      await page.close();
    },
    { scope: "worker" },
  ],
});
