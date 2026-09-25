import { expect, test } from "./playwright/fixtures";
import {
  createNote,
  getNote,
  getNotes,
  noteCard,
  noteForm,
  overviewNotes,
  trackNoteSaves,
  waitForNoteSave,
} from "./helpers/note";
import { vehicleSelect } from "./helpers/vehicle-select";

/**
 * Note CRUD flows. A note lives in two places on a vehicle: the vehicle's
 * Notes page (`/vehicles/:id/notes`) and the Notes section of its overview
 * (`/vehicles/:id`, first three notes). Every flow checks both.
 *
 * Notes have no save button — the form persists itself through autosave — so
 * "create" here means typing into `/notes/new` and waiting for the POST the
 * autosave sends. The timing of that save is covered in note-autosave.spec.ts.
 *
 * Vehicles (and their notes, via cascade) are cleaned up by the auto
 * `vehicles` fixture.
 */

test.describe("Create note", () => {
  test("should create a note that shows on the vehicle's notes page and overview", async ({ page, vehicles }) => {
    const vehicle = await vehicles.create({ name: "Note Create Car" });

    await page.goto(`/vehicles/${vehicle.id}/notes`);
    await expect(page.getByText("No notes found")).toBeVisible();
    await page.getByRole("link", { name: "Create note" }).click();

    const form = noteForm(page);
    await expect(form.dialog).toBeVisible();
    await expect(page).toHaveURL(/\/notes\/new$/);
    // Opened over the vehicle's page, so that vehicle is preselected
    await expect(vehicleSelect(page).trigger(vehicle.name)).toBeVisible();

    const createResponse = waitForNoteSave(page, "POST");
    await form.title.fill("Winter tyres e2e");
    await form.editor.fill("Swap to studded tyres before November");
    const created = await (await createResponse).json();

    // Autosave swaps the URL over to the new note, so a reload keeps editing it
    await expect(page).toHaveURL(new RegExp(`/notes/${created.id}/edit$`));

    await form.close.click();
    await expect(form.dialog).toBeHidden();
    await expect(page).toHaveURL(new RegExp(`/vehicles/${vehicle.id}/notes$`));

    // Server has the whole note, body included (the close flushes anything
    // typed after the create went out)
    await expect.poll(async () => (await getNote(page, created.id))?.content).toContain("studded tyres");
    expect((await getNote(page, created.id))?.vehicleId).toBe(vehicle.id);

    // Vehicle notes page
    await expect(noteCard(page, "Winter tyres e2e")).toBeVisible();
    await expect(page.getByText("Swap to studded tyres before November")).toBeVisible();

    // Vehicle overview
    await page.goto(`/vehicles/${vehicle.id}`);
    const overview = overviewNotes(page);
    await expect(noteCard(overview, "Winter tyres e2e")).toBeVisible();
    await expect(overview.getByText("Swap to studded tyres before November")).toBeVisible();
  });
});

test.describe("Read note", () => {
  test("should open a note from the vehicle's notes page", async ({ page, vehicles }) => {
    const vehicle = await vehicles.create({ name: "Note Read Car" });
    await createNote(page, { vehicleId: vehicle.id!, title: "Read from notes page e2e", content: "<p>Body</p>" });

    await page.goto(`/vehicles/${vehicle.id}/notes`);
    await noteCard(page, "Read from notes page e2e").click();

    const form = noteForm(page);
    await expect(form.dialog).toBeVisible();
    await expect(form.title).toHaveValue("Read from notes page e2e");
    await expect(form.editor).toHaveText("Body");
  });

  test("should open a note from the overview without saving anything", async ({ page, vehicles }) => {
    const vehicle = await vehicles.create({ name: "Note Overview Car" });
    await createNote(page, { vehicleId: vehicle.id!, title: "Read from overview e2e", content: "<p>Body</p>" });

    await page.goto(`/vehicles/${vehicle.id}`);
    const saves = trackNoteSaves(page);
    await noteCard(overviewNotes(page), "Read from overview e2e").click();

    const form = noteForm(page);
    await expect(form.title).toHaveValue("Read from overview e2e");
    await expect(form.editor).toHaveText("Body");

    // Opening and closing an untouched note must not write to it — a stray
    // PATCH here means the form's snapshot doesn't match the server's.
    await form.close.click();
    await expect(form.dialog).toBeHidden();
    await page.waitForLoadState("networkidle");
    expect(saves.count).toBe(0);
  });
});

test.describe("Delete note", () => {
  test("should delete a note and remove it from the notes page and overview", async ({ page, vehicles }) => {
    const vehicle = await vehicles.create({ name: "Note Delete Car" });
    const note = await createNote(page, { vehicleId: vehicle.id!, title: "Doomed note e2e" });
    await createNote(page, { vehicleId: vehicle.id!, title: "Surviving note e2e" });

    // Present in both places before the delete
    await page.goto(`/vehicles/${vehicle.id}`);
    await expect(noteCard(overviewNotes(page), "Doomed note e2e")).toBeVisible();

    await page.goto(`/vehicles/${vehicle.id}/notes`);
    await noteCard(page, "Doomed note e2e").click();

    const form = noteForm(page);
    await expect(form.title).toHaveValue("Doomed note e2e");
    await form.deleteButton.click();

    // Confirmation shows what is being deleted
    const deleteDialog = page.getByRole("alertdialog").or(page.getByRole("dialog", { name: "Delete note" }));
    await expect(page.getByTestId("note-delete-dialog")).toBeVisible();
    await expect(page.getByTestId("note-delete-dialog")).toContainText("Doomed note e2e");
    await expect(page.getByTestId("note-delete-dialog")).toContainText(vehicle.name);

    // Wait on the DELETE response instead of the toast, which auto-dismisses
    const deleteResponse = page.waitForResponse(
      (response) => response.request().method() === "DELETE" && response.url().endsWith(`/api/notes/${note.id}`),
    );
    await deleteDialog.getByRole("button", { name: "Delete note" }).click();
    expect((await deleteResponse).ok()).toBe(true);

    await expect(form.dialog).toBeHidden();
    await expect(page).toHaveURL(new RegExp(`/vehicles/${vehicle.id}/notes$`));

    // Gone from the vehicle notes page, the other note stays
    await expect(noteCard(page, "Doomed note e2e")).toHaveCount(0);
    await expect(noteCard(page, "Surviving note e2e")).toBeVisible();

    // Gone from the overview
    await page.goto(`/vehicles/${vehicle.id}`);
    const overview = overviewNotes(page);
    await expect(noteCard(overview, "Surviving note e2e")).toBeVisible();
    await expect(noteCard(overview, "Doomed note e2e")).toHaveCount(0);

    // And from the server
    expect((await getNotes(page)).map((n) => n.id)).not.toContain(note.id);
  });

  test("should show the empty states once the last note is deleted", async ({ page, vehicles }) => {
    const vehicle = await vehicles.create({ name: "Note Last Delete Car" });
    await createNote(page, { vehicleId: vehicle.id!, title: "Only note e2e" });

    await page.goto(`/vehicles/${vehicle.id}`);
    await noteCard(overviewNotes(page), "Only note e2e").click();
    await noteForm(page).deleteButton.click();
    await expect(page.getByTestId("note-delete-dialog")).toBeVisible();

    const deleteResponse = page.waitForResponse((response) => response.request().method() === "DELETE");
    await page
      .getByRole("alertdialog")
      .or(page.getByRole("dialog", { name: "Delete note" }))
      .getByRole("button", { name: "Delete note" })
      .click();
    expect((await deleteResponse).ok()).toBe(true);

    await expect(overviewNotes(page).getByText("No notes yet")).toBeVisible();

    await page.goto(`/vehicles/${vehicle.id}/notes`);
    await expect(page.getByText("No notes found")).toBeVisible();
  });
});
