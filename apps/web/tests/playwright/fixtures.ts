import { type BrowserContext, test as baseTest } from "@playwright/test";
import type { CreateVehicleSchemaType } from "@repo/validation";

import { completeOnboarding } from "../helpers/onboarding";
import { deleteTestUser, registerAndVerify } from "../helpers/users";
import { createVehicle, deleteVehicle, getVehicles } from "../helpers/vehicle";

type StorageState = Awaited<ReturnType<BrowserContext["storageState"]>>;

type CreatedVehicle = CreateVehicleSchemaType & { id?: string };

type VehicleFactory = {
  create: (overrides?: Partial<CreateVehicleSchemaType>) => Promise<CreatedVehicle>;
  delete: (vehicleId: string) => Promise<void>;
};

export * from "@playwright/test";
export const test = baseTest.extend<{ vehicles: VehicleFactory }, { workerStorageState: StorageState }>({
  // Override the built-in option so `page` uses our per-worker file
  storageState: ({ workerStorageState }, use) => use(workerStorageState),

  // Authenticate once per worker with a worker-scoped fixture.
  workerStorageState: [
    async ({ browser }, use) => {
      // create new page instance — baseURL inherits from playwright.config so the
      // page hits the right port in CI (vite preview :4173) vs local (vite dev :5173).
      const page = await browser.newPage({ storageState: undefined });

      // get fresh user
      await registerAndVerify(page);
      await completeOnboarding(page);

      // give the page a unique storage state with the user's credentials'
      const state = await page.context().storageState();

      await use(state);

      // Clean up user
      await deleteTestUser(page);
      await page.close();
    },
    { scope: "worker" },
  ],

  // Auto-runs for every test so leftover vehicles (including ones created via the UI
  // in tests that don't destructure `vehicles`) are always cleaned up between tests.
  vehicles: [
    async ({ page }, use) => {
      const factory: VehicleFactory = {
        create: async (overrides) => await createVehicle(page, overrides),
        delete: async (vehicleId: string) => await deleteVehicle(page, vehicleId),
      };

      await use(factory);

      const vehicles = await getVehicles(page);
      for (const vehicle of vehicles) {
        if (vehicle.isOwnerUser) {
          await deleteVehicle(page, vehicle.vehicleData.id);
        }
      }
    },
    { auto: true },
  ],
});
