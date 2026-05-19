import { test as baseTest } from "@playwright/test";

import { deleteTestUser, getActiveTestSession, loginToTestUser } from "../helpers/auth-api";
import { createReadyTestUser, type TestUserOptions } from "../helpers/users";

export * from "@playwright/test";

type FreshUser = {
  user: TestUserOptions;
  // Tests should call this whenever they rotate the user's password (e.g. the
  // forgot-password flow) so teardown knows which credentials are still valid.
  setPassword: (newPassword: string) => void;
  logout: () => Promise<void>;
};

export const test = baseTest.extend<{ freshUser: FreshUser }>({
  storageState: { cookies: [], origins: [] },
  freshUser: async ({ page }, use) => {
    const user = await createReadyTestUser(page);

    let currentPassword = user.password;
    const setPassword = (newPassword: string) => {
      currentPassword = newPassword;
    };

    const logout = async () => {
      await page.context().clearCookies();
    };

    await use({ user, setPassword, logout });

    // Re-authenticate if the test left us logged out (e.g. forgot-password
    // flows invalidate the original session). Without this, deleteTestUser
    // would hit /api/auth/delete-user with no session and the user would leak.
    if (!(await getActiveTestSession(page))) {
      await loginToTestUser(page, {
        email: user.email,
        password: currentPassword,
      });
    }

    await deleteTestUser(page);
  },
});
