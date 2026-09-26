import { expect, type Page } from "@playwright/test";

/**
 * Drives `VehicleSelect`'s desktop dropdown (USelectMenu) in e2e. Twin of
 * `src/test/vehicleSelect.ts` (component tests) with the same shape — the two
 * runners have different locator APIs, so they can't share one module, but a
 * markup change to the picker only needs fixing in these two places.
 *
 * Desktop only: the mobile layout swaps the dropdown for a drawer.
 */
const PLACEHOLDER = "Select a vehicle";

export function vehicleSelect(page: Page) {
  const trigger = (name: string = PLACEHOLDER) => page.getByRole("button", { name });

  return {
    /** Named by the selected vehicle, or the placeholder while nothing is picked. */
    trigger,

    /** Opens the dropdown and picks `vehicleName`; resolves once the pick has landed. */
    async select(vehicleName: string) {
      await trigger().click();
      await page.getByRole("option", { name: vehicleName }).click();
      await expect(page.getByRole("listbox")).toBeHidden();
    },

    /** Read off aria-describedby — the default message matches the placeholder text. */
    async expectError(message = PLACEHOLDER, triggerName: string = PLACEHOLDER) {
      await expect(trigger(triggerName)).toHaveAccessibleDescription(message);
    },
  };
}
