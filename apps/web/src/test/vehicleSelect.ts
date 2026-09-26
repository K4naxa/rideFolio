import { expect } from "vitest";
import { page } from "vitest/browser";

/**
 * Drives `VehicleSelect`'s desktop dropdown (USelectMenu) the way a user does.
 * Every form that embeds the picker goes through this, so a change to the
 * component's markup is fixed here once rather than in each form's spec.
 * The e2e suite keeps a twin with the same shape in `tests/helpers/vehicle-select.ts`.
 *
 * Queries run on `page`, not a render's `screen`: the listbox is portaled out of
 * the render container, and a component test only ever mounts one picker.
 *
 * Desktop only — callers set a desktop viewport, otherwise `useIsMobile` swaps
 * the dropdown for a drawer.
 */
const PLACEHOLDER = "Select a vehicle";

export const vehicleSelect = {
  /**
   * The trigger button. Its accessible name is the selected vehicle's name, or
   * the placeholder while nothing is picked (set explicitly in VehicleSelect —
   * Reka's own default is a generic "Show popup").
   */
  trigger: (name: string = PLACEHOLDER) => page.getByRole("button", { name }),

  /** Opens the dropdown and picks `vehicleName`; resolves once the pick has landed. */
  async select(vehicleName = "Test Car") {
    await vehicleSelect.trigger().click();
    await page.getByRole("option", { name: vehicleName }).click();
    // The listbox closing is what confirms the pick reached the form.
    await expect.element(page.getByRole("listbox")).not.toBeInTheDocument();
  },

  /**
   * Asserts the field's validation message. It is read off the trigger's
   * accessible description (aria-describedby) rather than by text, because the
   * default message is the same string as the placeholder.
   */
  async expectError(message = PLACEHOLDER, triggerName: string = PLACEHOLDER) {
    await expect.element(vehicleSelect.trigger(triggerName)).toHaveAccessibleDescription(message);
  },
};
