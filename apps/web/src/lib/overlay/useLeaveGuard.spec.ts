import { afterEach, describe, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-vue";
import { defineComponent, h, ref } from "vue";
import { createMemoryHistory, createRouter, RouterView } from "vue-router";
import { TooltipProvider } from "reka-ui";
import OverlayPage from "@/lib/overlay/OverlayPage.vue";

/**
 * The leave guard, driven through OverlayPage the way a form uses it.
 *
 * `onBeforeRouteLeave` only registers under a RouterView, which renderWithApp
 * does not mount, so this spec builds its own router: the form at `/form`, the
 * dashboard the overlay closes to, and one more page to navigate to.
 */

const { isMobileRef } = await vi.hoisted(async () => {
  const { ref } = await import("vue");
  return { isMobileRef: ref(false) };
});

vi.mock("@/lib/composables/useMediaQuery.ts", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useIsMobile: () => isMobileRef,
}));

afterEach(() => {
  isMobileRef.value = false;
});

async function renderForm({ dirty = false, eyebrow }: { dirty?: boolean; eyebrow?: string } = {}) {
  const isDirty = ref(dirty);
  const Form = defineComponent(
    () => () =>
      h(
        OverlayPage,
        { title: "Edit note", eyebrow, dismiss: "close", dirty: isDirty.value },
        { default: () => h("p", "Note body") },
      ),
  );
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/", name: "Dashboard", component: { render: () => h("p", "Dashboard page") } },
      { path: "/form", component: Form },
      { path: "/elsewhere", component: { render: () => h("p", "Elsewhere page") } },
    ],
  });
  await router.push("/form");

  render(
    defineComponent(() => () => h(TooltipProvider, null, () => h(RouterView))),
    { global: { plugins: [router] } },
  );
  await expect.element(page.getByText("Note body")).toBeVisible();

  return { router, isDirty };
}

const prompt = () => page.getByRole("dialog", { name: "Discard changes?" });
const path = (router: Awaited<ReturnType<typeof renderForm>>["router"]) => router.currentRoute.value.path;

async function clickBackdrop() {
  // The form's own modal overlay; the prompt adds a second one once it opens.
  const backdrop = page.elementLocator(document.querySelector('[data-slot="overlay"]')!);
  await backdrop.click({ position: { x: 5, y: 5 } });
}

describe("leave guard", () => {
  describe("without changes", () => {
    test("close leaves straight away", async () => {
      const { router } = await renderForm();

      await page.getByRole("button", { name: "Close" }).click();

      await vi.waitFor(() => expect(path(router)).toBe("/"));
      await expect.element(prompt()).not.toBeInTheDocument();
    });

    test("a click outside the dialog leaves straight away", async () => {
      const { router } = await renderForm();

      await clickBackdrop();

      await vi.waitFor(() => expect(path(router)).toBe("/"));
    });

    test("closing the tab is not held up", async () => {
      await renderForm();

      const event = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(event);

      expect(event.defaultPrevented).toBe(false);
    });
  });

  describe("with unsaved changes", () => {
    test("close asks first and keeps the form", async () => {
      const { router } = await renderForm({ dirty: true });

      await page.getByRole("button", { name: "Close" }).click();

      await expect.element(prompt()).toBeVisible();
      expect(path(router)).toBe("/form");
    });

    test("Keep editing stays on the form", async () => {
      const { router } = await renderForm({ dirty: true });

      await page.getByRole("button", { name: "Close" }).click();
      await prompt().getByRole("button", { name: "Keep editing" }).click();

      await expect.element(prompt()).not.toBeInTheDocument();
      await expect.element(page.getByText("Note body")).toBeVisible();
      expect(path(router)).toBe("/form");
    });

    test("Discard leaves", async () => {
      const { router } = await renderForm({ dirty: true });

      await page.getByRole("button", { name: "Close" }).click();
      await prompt().getByRole("button", { name: "Discard" }).click();

      await vi.waitFor(() => expect(path(router)).toBe("/"));
    });

    test("names what would be lost, and offers no save", async () => {
      await renderForm({ dirty: true, eyebrow: "Refill" });

      await page.getByRole("button", { name: "Close" }).click();

      await expect.element(prompt().getByText("Your edits to this refill haven't been saved.")).toBeVisible();
      await expect.element(prompt().getByRole("button", { name: "Save" })).not.toBeInTheDocument();
    });

    test("a click outside the dialog asks first", async () => {
      const { router } = await renderForm({ dirty: true });

      await clickBackdrop();

      await expect.element(prompt()).toBeVisible();
      expect(path(router)).toBe("/form");
    });

    test("Escape asks first", async () => {
      const { router } = await renderForm({ dirty: true });

      await userEvent.keyboard("{Escape}");

      await expect.element(prompt()).toBeVisible();
      expect(path(router)).toBe("/form");
    });

    test("any other navigation asks first, then goes where it was headed", async () => {
      const { router } = await renderForm({ dirty: true });

      void router.push("/elsewhere");
      await prompt().getByRole("button", { name: "Discard" }).click();

      await vi.waitFor(() => expect(path(router)).toBe("/elsewhere"));
    });

    test("leaves without asking once the changes are saved", async () => {
      const { router, isDirty } = await renderForm({ dirty: true });

      isDirty.value = false;
      await page.getByRole("button", { name: "Close" }).click();

      await vi.waitFor(() => expect(path(router)).toBe("/"));
      await expect.element(prompt()).not.toBeInTheDocument();
    });

    test("closing the tab gets the browser's prompt", async () => {
      await renderForm({ dirty: true });

      const event = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(event);

      expect(event.defaultPrevented).toBe(true);
    });

    test("the mobile back button asks first", async () => {
      isMobileRef.value = true;
      const { router } = await renderForm({ dirty: true });

      await page.getByRole("button", { name: "Close" }).click();

      await expect.element(prompt()).toBeVisible();
      expect(path(router)).toBe("/form");
    });
  });
});
