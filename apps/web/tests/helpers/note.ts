import type { NoteView } from "@repo/validation";
import { type Locator, type Page, type Request } from "@playwright/test";

export type SeedNotePayload = {
  vehicleId: string;
  title: string;
  /** HTML as the editor writes it (`<p>…</p>`); plain text shows as one paragraph. */
  content?: string | null;
  pinned?: boolean;
};

/**
 * Seeds a note straight through the API — used by read/edit/delete and
 * form tests so they don't depend on the create-via-UI flow passing first.
 */
export async function createNote(page: Page, payload: SeedNotePayload): Promise<NoteView> {
  const res = await page.request.post("/api/notes", {
    data: { content: null, pinned: false, ...payload },
  });

  if (!res.ok()) {
    const body = await res.text().catch(() => "<unreadable body>");
    throw new Error(`Failed to seed test note (status: ${res.status()}): ${body}`);
  }

  return (await res.json()) as NoteView;
}

/** Every note the signed-in user can see, straight from the server. */
export async function getNotes(page: Page): Promise<NoteView[]> {
  const res = await page.request.get("/api/notes");
  if (!res.ok()) throw new Error(`Failed to fetch notes: ${await res.text()}`);
  return (await res.json()) as NoteView[];
}

export async function getNote(page: Page, noteId: string): Promise<NoteView | undefined> {
  return (await getNotes(page)).find((note) => note.id === noteId);
}

type NoteSave = { method: "POST" | "PATCH"; url: string; body: { title?: string; content?: string | null } };

/**
 * Records every note save the page sends — `POST /api/notes` for a new note,
 * `PATCH /api/notes/:id` for an existing one. The pin toggle has its own
 * endpoint (`/pin`) and isn't a form save, so it's left out.
 *
 * Counting requests rather than awaiting responses is what lets a test assert
 * that nothing was sent.
 */
export function trackNoteSaves(page: Page) {
  const saves: NoteSave[] = [];

  const onRequest = (request: Request) => {
    const method = request.method();
    const { pathname } = new URL(request.url());
    const isCreate = method === "POST" && pathname.endsWith("/api/notes");
    const isUpdate = method === "PATCH" && /\/api\/notes\/[^/]+$/.test(pathname);
    if (!isCreate && !isUpdate) return;
    saves.push({ method, url: request.url(), body: request.postDataJSON() } as NoteSave);
  };
  page.on("request", onRequest);

  return {
    saves,
    get count() {
      return saves.length;
    },
    get last() {
      return saves.at(-1);
    },
    stop: () => page.off("request", onRequest),
  };
}

/** Resolves once the next note save (POST or PATCH) has come back. */
export function waitForNoteSave(page: Page, method: "POST" | "PATCH" = "PATCH") {
  const path = method === "POST" ? /\/api\/notes$/ : /\/api\/notes\/[^/]+$/;
  return page.waitForResponse(
    (response) => response.request().method() === method && path.test(new URL(response.url()).pathname),
  );
}

/**
 * The note form. Its accessible name mixes the "Note" eyebrow with a title
 * that changes as the note is created and loaded, and the delete confirmation
 * is also a dialog named after notes — so it's pinned down by its title input.
 */
export function noteForm(page: Page) {
  const dialog = page.getByRole("dialog").filter({ has: page.getByPlaceholder("Note title") });
  return {
    dialog,
    title: dialog.getByPlaceholder("Note title"),
    /** TipTap's contenteditable. */
    editor: dialog.locator(".ProseMirror"),
    close: dialog.getByRole("button", { name: "Close", exact: true }),
    /** "Create note" on a new note, "Save note" on an existing one. */
    save: dialog.getByRole("button", { name: /^(Create|Save) note$/ }),
    /** The same button once nothing is left to save. */
    saved: dialog.getByRole("button", { name: "Note saved" }),
    pinButton: dialog.getByRole("button", { name: /^(Pin|Unpin) note$/ }),
    deleteButton: dialog.getByRole("button", { name: "Delete note" }),
  };
}

/** The overview's Notes section (the card grid under the "Notes" heading). */
export function overviewNotes(page: Page): Locator {
  return page.locator("section").filter({ has: page.getByRole("heading", { name: "Notes", exact: true }) });
}

/** A note card within `scope`, found by its title. */
export function noteCard(scope: Locator | Page, title: string): Locator {
  return scope.getByText(title, { exact: true });
}
