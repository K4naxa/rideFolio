import { type Page } from "@playwright/test";
import { expect, test } from "./playwright/fixtures";
import { createNote, getNote, noteCard, noteForm, trackNoteSaves, waitForNoteSave } from "./helpers/note";

/**
 * The note form saves only from its Create / Save button, like every other
 * activity form, and asks before unsaved changes are left behind. Pinning is an
 * action of its own that saves straight away, so it never counts as a change.
 *
 * Create and the lists it updates are covered in note-crud.spec.ts.
 */

const discardPrompt = (page: Page) => page.getByRole("dialog", { name: "Discard changes?" });

/** Lets a request that did go out surface as a `request` event before asserting none did. */
async function expectNoSave(page: Page, saves: ReturnType<typeof trackNoteSaves>) {
  await page.waitForTimeout(500);
  expect(saves.count).toBe(0);
}

/** Opens a note from its vehicle's notes page, so closing the form returns there. */
async function openFromNotesPage(page: Page, vehicleId: string, title: string) {
  await page.goto(`/vehicles/${vehicleId}/notes`);
  await noteCard(page, title).click();
  const form = noteForm(page);
  await expect(form.title).toHaveValue(title);
  return form;
}

test.describe("Saving", () => {
  test("should save edits only when Save is pressed", async ({ page, vehicles }) => {
    const vehicle = await vehicles.create({ name: "Note Save Car" });
    const note = await createNote(page, { vehicleId: vehicle.id!, title: "Save before" });

    const form = await openFromNotesPage(page, vehicle.id!, "Save before");
    const saves = trackNoteSaves(page);

    await form.title.fill("Save after");
    await form.editor.fill("Saved body");
    await expectNoSave(page, saves);

    const saved = waitForNoteSave(page, "PATCH");
    await form.save.click();
    expect((await saved).ok()).toBe(true);

    await expect(form.dialog).toBeHidden();
    await expect(discardPrompt(page)).toBeHidden();
    await expect(noteCard(page, "Save after")).toBeVisible();

    expect(saves.count).toBe(1);
    const stored = await getNote(page, note.id);
    expect(stored?.title).toBe("Save after");
    expect(stored?.content).toContain("Saved body");
  });

  test("should not submit when Enter is pressed in the title", async ({ page, vehicles }) => {
    const vehicle = await vehicles.create({ name: "Note Enter Car" });

    await page.goto(`/vehicles/${vehicle.id}/notes`);
    await page.getByRole("link", { name: "New note" }).click();
    const form = noteForm(page);
    const saves = trackNoteSaves(page);

    await form.title.fill("Enter stays");
    await form.title.press("Enter");

    await expectNoSave(page, saves);
    await expect(form.dialog).toBeVisible();
    await expect(form.title).toHaveValue("Enter stays");
  });

  test("should not save without a title", async ({ page, vehicles }) => {
    const vehicle = await vehicles.create({ name: "Note Invalid Car" });
    const note = await createNote(page, { vehicleId: vehicle.id!, title: "Must keep title" });

    const form = await openFromNotesPage(page, vehicle.id!, "Must keep title");
    const saves = trackNoteSaves(page);

    await form.title.fill("");
    await form.save.click();

    await expect(form.dialog.getByText("Title is required")).toBeVisible();
    await expectNoSave(page, saves);
    expect((await getNote(page, note.id))?.title).toBe("Must keep title");
  });

  test("should pin straight away without leaving unsaved changes", async ({ page, vehicles }) => {
    const vehicle = await vehicles.create({ name: "Note Pin Car" });
    const note = await createNote(page, { vehicleId: vehicle.id!, title: "Pin me" });

    const form = await openFromNotesPage(page, vehicle.id!, "Pin me");
    const saves = trackNoteSaves(page);

    const pinned = page.waitForResponse((r) => r.request().method() === "PATCH" && r.url().endsWith("/pin"));
    await form.pinButton.click();
    expect((await pinned).ok()).toBe(true);

    await form.close.click();
    await expect(form.dialog).toBeHidden();
    await expect(discardPrompt(page)).toBeHidden();

    expect(saves.count).toBe(0);
    expect((await getNote(page, note.id))?.pinned).toBe(true);
  });
});

test.describe("Unsaved changes", () => {
  test("should ask before closing, and keep the edit on Keep editing", async ({ page, vehicles }) => {
    const vehicle = await vehicles.create({ name: "Note Keep Car" });
    await createNote(page, { vehicleId: vehicle.id!, title: "Keep before" });

    const form = await openFromNotesPage(page, vehicle.id!, "Keep before");
    await form.title.fill("Keep after");
    await form.close.click();

    const prompt = discardPrompt(page);
    await expect(prompt).toBeVisible();
    await prompt.getByRole("button", { name: "Keep editing" }).click();

    await expect(prompt).toBeHidden();
    await expect(form.title).toHaveValue("Keep after");
    await expect(page).toHaveURL(/\/notes\/[^/]+\/edit$/);
  });

  test("should drop the edit on Discard", async ({ page, vehicles }) => {
    const vehicle = await vehicles.create({ name: "Note Discard Car" });
    const note = await createNote(page, { vehicleId: vehicle.id!, title: "Discard before" });

    const form = await openFromNotesPage(page, vehicle.id!, "Discard before");
    const saves = trackNoteSaves(page);
    await form.title.fill("Discard after");
    await form.close.click();
    await discardPrompt(page).getByRole("button", { name: "Discard" }).click();

    await expect(form.dialog).toBeHidden();
    await expect(page).toHaveURL(new RegExp(`/vehicles/${vehicle.id}/notes$`));
    await expect(noteCard(page, "Discard before")).toBeVisible();

    expect(saves.count).toBe(0);
    expect((await getNote(page, note.id))?.title).toBe("Discard before");
  });

  test("should ask before browser back", async ({ page, vehicles }) => {
    const vehicle = await vehicles.create({ name: "Note Back Car" });
    await createNote(page, { vehicleId: vehicle.id!, title: "Back before" });

    const form = await openFromNotesPage(page, vehicle.id!, "Back before");
    await form.title.fill("Back after");
    await page.goBack();

    await expect(discardPrompt(page)).toBeVisible();
    await discardPrompt(page).getByRole("button", { name: "Discard" }).click();
    await expect(page).toHaveURL(new RegExp(`/vehicles/${vehicle.id}/notes$`));
  });

  test("should ask before unloading the page", async ({ page, vehicles, browserName }) => {
    // Firefox and WebKit don't reliably raise beforeunload dialogs under automation
    test.skip(browserName !== "chromium", "beforeunload prompt is only reliable in Chromium automation");

    const vehicle = await vehicles.create({ name: "Note Unload Car" });
    const note = await createNote(page, { vehicleId: vehicle.id!, title: "Unload before" });

    await page.goto(`/notes/${note.id}/edit`);
    const form = noteForm(page);
    await expect(form.title).toHaveValue("Unload before");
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
