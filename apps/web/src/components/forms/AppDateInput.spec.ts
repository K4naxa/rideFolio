import { afterEach, describe, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { renderWithApp } from "@/test/renderWithApp.ts";
import AppDateInput from "@/components/forms/AppDateInput.vue";

// A real ref, so the component's `v-if="isMobile"` unwraps it in the template.
const { isMobileRef } = await vi.hoisted(async () => {
  const { ref } = await import("vue");
  return { isMobileRef: ref(false) };
});

vi.mock("@/lib/composables/useMediaQuery", () => ({ useIsMobile: () => isMobileRef }));

afterEach(() => {
  isMobileRef.value = false;
});

// Local wall-clock times throughout: the component works in the browser's zone, so
// asserting on getHours()/getDate() keeps the test independent of the runner's TZ.
const MARCH_10_AT_14_35 = new Date(2026, 2, 10, 14, 35);

function renderDateInput(modelValue: Date | string | undefined) {
  const onUpdate = vi.fn();
  const result = renderWithApp(AppDateInput, {
    props: { modelValue, "onUpdate:modelValue": onUpdate },
  });
  return Object.assign(result, { onUpdate });
}

/** Opens the calendar popover and picks `day` of the month it opens on. */
async function pickDay(day: number) {
  await page.getByRole("button", { name: "Select a date" }).click();
  await page.getByRole("gridcell").getByText(String(day), { exact: true }).click();
}

function lastEmitted(onUpdate: ReturnType<typeof vi.fn>): Date {
  expect(onUpdate).toHaveBeenCalled();
  return onUpdate.mock.lastCall![0];
}

describe("AppDateInput", () => {
  test("shows the day of an ISO string model", async () => {
    // Edit forms seed the model straight from API JSON, so it arrives as a string.
    renderDateInput(MARCH_10_AT_14_35.toISOString());

    await expect.element(page.getByRole("spinbutton", { name: /day/i })).toHaveTextContent("10");
    await expect.element(page.getByRole("spinbutton", { name: /month/i })).toHaveTextContent("03");
    await expect.element(page.getByRole("spinbutton", { name: /year/i })).toHaveTextContent("2026");
  });

  // Regression: the setter called getHours() on the raw model, which threw
  // "getHours is not a function" on every edit form and left the date unchanged.
  test("changes the day of an ISO string model and keeps its time", async () => {
    const { onUpdate } = renderDateInput(MARCH_10_AT_14_35.toISOString());

    await pickDay(15);

    const emitted = lastEmitted(onUpdate);
    expect(emitted).toBeInstanceOf(Date);
    expect(emitted.getFullYear()).toBe(2026);
    expect(emitted.getMonth()).toBe(2);
    expect(emitted.getDate()).toBe(15);
    expect(emitted.getHours()).toBe(14);
    expect(emitted.getMinutes()).toBe(35);
  });

  test("changes the day of a Date model and keeps its time", async () => {
    const { onUpdate } = renderDateInput(MARCH_10_AT_14_35);

    await pickDay(20);

    const emitted = lastEmitted(onUpdate);
    expect(emitted.getDate()).toBe(20);
    expect(emitted.getHours()).toBe(14);
    expect(emitted.getMinutes()).toBe(35);
  });

  test("zeroes seconds and milliseconds carried over from the previous value", async () => {
    const { onUpdate } = renderDateInput(new Date(2026, 2, 10, 9, 5, 42, 123));

    await pickDay(11);

    const emitted = lastEmitted(onUpdate);
    expect(emitted.getHours()).toBe(9);
    expect(emitted.getMinutes()).toBe(5);
    expect(emitted.getSeconds()).toBe(0);
    expect(emitted.getMilliseconds()).toBe(0);
  });

  test("does not modify the Date it was given", async () => {
    const original = new Date(MARCH_10_AT_14_35);
    const { onUpdate } = renderDateInput(original);

    await pickDay(12);

    expect(lastEmitted(onUpdate)).not.toBe(original);
    expect(original.getTime()).toBe(MARCH_10_AT_14_35.getTime());
  });
});
