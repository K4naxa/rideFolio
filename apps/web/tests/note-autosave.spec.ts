import { type Page } from "@playwright/test";
import { expect, test } from "./playwright/fixtures";
import {
  createNote,
  getNote,
  noteCard,
  noteForm,
  overviewNotes,
  trackNoteSaves,
  waitForNoteSave,
} from "./helpers/note";
import { AUTO_SAVE_DEBOUNCE, AUTO_SAVE_MAX_WAIT } from "../src/lib/composables/useAutoSave";

/**
 * Note autosave (`useAutoSave` via `useNoteAutoSave`). The note form has no
 * save button, so these are the only paths by which a note reaches the server:
 *
 * - debounce: a save `AUTO_SAVE_DEBOUNCE` ms after the last change
 * - max wait: a save at most `AUTO_SAVE_MAX_WAIT` ms into continuous typing
 * - backup flushes: on unmount (closing the form) and when the page is hidden
 * - a `beforeunload` prompt while there are unsaved changes
 *
 * Timing is driven by Playwright's fake clock rather than real sleeps.
 * `watchDebounced` runs on `setTimeout`, which the clock owns, while the
 * network stays real — so "nothing was sent at 1499 ms, one save at 1500 ms"
 * is exact instead of a race against the runner. The clock is installed before
 * the app loads and left running until the form is ready, then frozen.
 *
 * With the clock frozen, a save that does go out can only have come from the
 * flush under test — that's what makes the backup-save tests meaningful.
 *
 * Not covered: closing the actual browser tab. That doesn't unmount Vue, and
 * while the `visibilitychange` flush does run, its XHR isn't `keepalive`, so
 * the browser is free to abort it mid-unload. The hooks themselves are tested
 * below; whether the request outlives a real tab close can't be asserted
 * reliably.
 */

/**
 * Freezes page time. Jumping a full debounce fires any debounce left pending by
 * a change before this point (form hydration on load), which also clears
 * VueUse's maxWait timer — otherwise maxWait keeps counting from the load,
 * not from the test's first edit.
 */
async function freezeClock(page: Page) {
  const now = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(now + AUTO_SAVE_DEBOUNCE);
}

/**
 * Asserting that a request did *not* go out needs a moment of real time for
 * one that did to surface as a `request` event. The page clock is frozen, so
 * this can't let an autosave timer fire.
 */
async function expectNoSaveYet(page: Page, saves: ReturnType<typeof trackNoteSaves>) {
  await page.waitForTimeout(300);
  expect(saves.count).toBe(0);
}

/** Opens an existing note's form with the fake clock installed, then freezes it. */
async function openNoteFrozen(page: Page, noteId: string, title: string) {
  await page.clock.install();
  await page.goto(`/notes/${noteId}/edit`);
  const form = noteForm(page);
  await expect(form.title).toHaveValue(title);
  await page.waitForLoadState("networkidle");
  await freezeClock(page);
  return form;
}

test.describe("Autosave timing", () => {
  test("should save once the debounce elapses after the last change", async ({ page, vehicles }) => {
    const vehicle = await vehicles.create({ name: "Debounce Car" });
    const note = await createNote(page, { vehicleId: vehicle.id!, title: "Debounce before" });

    const form = await openNoteFrozen(page, note.id, "Debounce before");
    const saves = trackNoteSaves(page);

    await form.title.fill("Debounce after");

    await page.clock.runFor(AUTO_SAVE_DEBOUNCE - 1);
    await expectNoSaveYet(page, saves);

    const saved = waitForNoteSave(page, "PATCH");
    await page.clock.runFor(1);
    expect((await saved).ok()).toBe(true);

    expect(saves.count).toBe(1);
    expect(saves.last?.url).toContain(`/api/notes/${note.id}`);
    expect(saves.last?.body.title).toBe("Debounce after");

    // Persisted: a reload shows the saved title
    await page.clock.resume();
    await page.reload();
    await expect(noteForm(page).title).toHaveValue("Debounce after");
    expect((await getNote(page, note.id))?.title).toBe("Debounce after");
  });

  test("should restart the debounce on every change and save the latest value", async ({ page, vehicles }) => {
    const vehicle = await vehicles.create({ name: "Debounce Reset Car" });
    const note = await createNote(page, { vehicleId: vehicle.id!, title: "Reset start" });

    const form = await openNoteFrozen(page, note.id, "Reset start");
    const saves = trackNoteSaves(page);

    await form.title.fill("Reset first edit");
    await page.clock.runFor(AUTO_SAVE_DEBOUNCE - 500);
    await form.title.fill("Reset second edit");
    await page.clock.runFor(AUTO_SAVE_DEBOUNCE - 500);

    // Past one full debounce since the first edit, but not since the second
    await expectNoSaveYet(page, saves);

    const saved = waitForNoteSave(page, "PATCH");
    await page.clock.runFor(500);
    await saved;

    expect(saves.count).toBe(1);
    expect(saves.last?.body.title).toBe("Reset second edit");
  });

  test("should save at the max wait while the user keeps typing", async ({ page, vehicles }) => {
    const vehicle = await vehicles.create({ name: "Max Wait Car" });
    const note = await createNote(page, {
      vehicleId: vehicle.id!,
      title: "Max wait start",
    });

    const form = await openNoteFrozen(page, note.id, "Max wait start");
    const saves = trackNoteSaves(page);

    const step = AUTO_SAVE_DEBOUNCE - 500;
    const safetyMargin = AUTO_SAVE_DEBOUNCE / 2;
    const editCount = Math.ceil((AUTO_SAVE_MAX_WAIT - safetyMargin) / step);

    for (let i = 0; i < editCount; i++) {
      await form.title.fill(`Max wait edit ${i}`);

      const elapsed = Math.min((i + 1) * step, AUTO_SAVE_MAX_WAIT - safetyMargin);

      const previousElapsed = i * step;
      await page.clock.runFor(elapsed - previousElapsed);
    }

    await expectNoSaveYet(page, saves);

    const saved = waitForNoteSave(page, "PATCH");
    await page.clock.runFor(safetyMargin);
    expect((await saved).ok()).toBe(true);

    expect(saves.count).toBe(1);
    expect(saves.last?.body.title).toBe(`Max wait edit ${editCount - 1}`);

    await page.clock.runFor(AUTO_SAVE_DEBOUNCE);
    await page.waitForTimeout(300);
    expect(saves.count).toBe(1);
  });

  test("should create a new note once, then update it", async ({ page, vehicles }) => {
    const vehicle = await vehicles.create({ name: "Autosave Create Car" });

    await page.clock.install();
    await page.goto(`/vehicles/${vehicle.id}/notes`);
    await page.getByRole("link", { name: "Create note" }).click();
    const form = noteForm(page);
    await expect(form.dialog).toBeVisible();
    await page.waitForLoadState("networkidle");
    await freezeClock(page);

    const saves = trackNoteSaves(page);
    await form.title.fill("Autosave created");

    await page.clock.runFor(AUTO_SAVE_DEBOUNCE - 1);
    await expectNoSaveYet(page, saves);

    const createResponse = waitForNoteSave(page, "POST");
    await page.clock.runFor(1);
    const created = await (await createResponse).json();

    expect(saves.saves.map((s) => s.method)).toEqual(["POST"]);
    expect(saves.last?.body.title).toBe("Autosave created");

    // Let the app switch over to the edit route and load the new note
    await page.clock.resume();
    await expect(page).toHaveURL(new RegExp(`/notes/${created.id}/edit$`));
    await page.waitForLoadState("networkidle");
    await freezeClock(page);

    // The next change updates the created note instead of creating another
    await form.title.fill("Autosave created then edited");
    const updateResponse = waitForNoteSave(page, "PATCH");
    await page.clock.runFor(AUTO_SAVE_DEBOUNCE);
    await updateResponse;

    expect(saves.saves.map((s) => s.method)).toEqual(["POST", "PATCH"]);
    expect(saves.last?.url).toContain(`/api/notes/${created.id}`);
    expect((await getNote(page, created.id))?.title).toBe("Autosave created then edited");
  });

  test("should not save while the title is empty", async ({ page, vehicles }) => {
    const vehicle = await vehicles.create({ name: "Invalid Save Car" });
    const note = await createNote(page, { vehicleId: vehicle.id!, title: "Must keep title" });

    const form = await openNoteFrozen(page, note.id, "Must keep title");
    const saves = trackNoteSaves(page);

    // Title is required by noteSchema; an invalid snapshot is held back, not sent
    await form.title.fill("");
    await page.clock.runFor(AUTO_SAVE_MAX_WAIT);
    await form.close.click();
    await expect(form.dialog).toBeHidden();

    await expectNoSaveYet(page, saves);
    expect((await getNote(page, note.id))?.title).toBe("Must keep title");
  });
});

test.describe("Autosave backup saves", () => {
  test("should flush unsaved changes when the form is closed before the debounce", async ({ page, vehicles }) => {
    const vehicle = await vehicles.create({ name: "Flush Close Car" });
    const note = await createNote(page, { vehicleId: vehicle.id!, title: "Flush before close" });

    // Open from the vehicle's notes page so closing returns there
    await page.clock.install();
    await page.goto(`/vehicles/${vehicle.id}/notes`);
    await noteCard(page, "Flush before close").click();
    const form = noteForm(page);
    await expect(form.title).toHaveValue("Flush before close");
    await page.waitForLoadState("networkidle");
    await freezeClock(page);

    const saves = trackNoteSaves(page);
    await form.title.fill("Flushed on close");

    // Clock is frozen: the debounce can't fire, so only the unmount flush saves
    const saved = waitForNoteSave(page, "PATCH");
    await form.close.click();
    expect((await saved).ok()).toBe(true);
    await expect(form.dialog).toBeHidden();

    expect(saves.count).toBe(1);
    expect(saves.last?.body.title).toBe("Flushed on close");

    await page.clock.resume();
    expect((await getNote(page, note.id))?.title).toBe("Flushed on close");

    // Both lists pick up the flushed title
    await expect(noteCard(page, "Flushed on close")).toBeVisible();
    await page.goto(`/vehicles/${vehicle.id}`);
    await expect(noteCard(overviewNotes(page), "Flushed on close")).toBeVisible();
  });

  test("should create a new note when the form is closed before the debounce", async ({ page, vehicles }) => {
    const vehicle = await vehicles.create({ name: "Flush Create Car" });

    await page.clock.install();
    await page.goto(`/vehicles/${vehicle.id}/notes`);
    await page.getByRole("link", { name: "Create note" }).click();
    const form = noteForm(page);
    await expect(form.dialog).toBeVisible();
    await page.waitForLoadState("networkidle");
    await freezeClock(page);

    const saves = trackNoteSaves(page);
    await form.title.fill("Created on close");

    const created = waitForNoteSave(page, "POST");
    await form.close.click();
    expect((await created).ok()).toBe(true);

    expect(saves.saves.map((s) => s.method)).toEqual(["POST"]);

    await page.clock.resume();
    await expect(form.dialog).toBeHidden();
    await expect(noteCard(page, "Created on close")).toBeVisible();
    await page.goto(`/vehicles/${vehicle.id}`);
    await expect(noteCard(overviewNotes(page), "Created on close")).toBeVisible();
  });

  test("should flush unsaved changes when the page is hidden", async ({ page, vehicles }) => {
    const vehicle = await vehicles.create({ name: "Flush Hidden Car" });
    const note = await createNote(page, { vehicleId: vehicle.id!, title: "Hidden before" });

    const form = await openNoteFrozen(page, note.id, "Hidden before");
    const saves = trackNoteSaves(page);
    await form.title.fill("Hidden after");

    // What an iOS PWA going to the background (or a tab switch) looks like to the page
    const saved = waitForNoteSave(page, "PATCH");
    await page.evaluate(() => {
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect((await saved).ok()).toBe(true);

    expect(saves.count).toBe(1);
    expect(saves.last?.body.title).toBe("Hidden after");
    expect((await getNote(page, note.id))?.title).toBe("Hidden after");
  });

  test("should ask before unloading the page with unsaved changes", async ({ page, vehicles, browserName }) => {
    // Firefox and WebKit don't reliably raise beforeunload dialogs under automation
    test.skip(browserName !== "chromium", "beforeunload prompt is only reliable in Chromium automation");

    const vehicle = await vehicles.create({ name: "Unload Guard Car" });
    const note = await createNote(page, { vehicleId: vehicle.id!, title: "Unload before" });

    const form = await openNoteFrozen(page, note.id, "Unload before");
    await form.title.fill("Unload after");

    const dialog = page.waitForEvent("dialog");
    await page.close({ runBeforeUnload: true });
    const prompt = await dialog;
    expect(prompt.type()).toBe("beforeunload");
    await prompt.dismiss();

    // Staying on the page keeps the edit in place
    expect(page.isClosed()).toBe(false);
    await expect(form.title).toHaveValue("Unload after");
  });
});
