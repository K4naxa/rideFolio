import { afterEach, describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import type { NoteView } from "@repo/validation";
import { renderWithApp } from "@/test/renderWithApp.ts";
import NoteItem from "@/components/notes/NoteItem.vue";

declare global {
  interface Window {
    __xss?: number;
  }
}

const note = (content: string): NoteView => ({
  id: "note-1",
  title: "Shared note",
  content,
  pinned: false,
  createdAt: new Date("2026-01-01T10:00:00Z"),
  updatedAt: new Date("2026-01-01T10:00:00Z"),
  vehicleId: "vehicle-1",
});

afterEach(() => {
  delete window.__xss;
});

describe("NoteItem preview", () => {
  // Notes are shared through groups, so their HTML comes from other users.
  test("does not run script embedded in another user's note content", async () => {
    renderWithApp(NoteItem, {
      props: {
        note: note(
          `<p>Oil change due</p>` +
            `<img src="x" onerror="window.__xss = 1">` +
            `<p><a href="javascript:window.__xss = 2">click</a></p>` +
            `<svg><animate onbegin="window.__xss = 3" attributeName="x" dur="1s"></animate></svg>`,
        ),
      },
    });

    await expect.element(page.getByText("Oil change due")).toBeVisible();
    // Give a broken <img> time to fire onerror if it had been rendered.
    await new Promise((resolve) => setTimeout(resolve, 300));

    expect(window.__xss).toBeUndefined();
    expect(document.querySelector("[onerror], [onbegin], a[href^='javascript:']")).toBeNull();
  });
});
