import { afterEach, describe, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { h } from "vue";
import { renderWithApp } from "@/test/renderWithApp.ts";
import OverlayPage from "@/lib/overlay/OverlayPage.vue";

// A real ref, so the component's `v-if="isMobile"` unwraps it in the template.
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

function renderOverlay(props: Record<string, unknown> = {}, slots: Record<string, () => unknown> = {}) {
  return renderWithApp(OverlayPage, {
    props: { title: "Units & region", ...props },
    slots: { default: () => h("p", "Volume unit"), ...slots },
  });
}

function withActions() {
  const onDelete = vi.fn();
  renderOverlay(
    {
      title: "Edit note",
      dismiss: "close",
      actions: [{ label: "Delete note", icon: "i-lucide-trash", onSelect: onDelete }],
    },
    { submit: () => h("button", { type: "button" }, "Save") },
  );
  return { onDelete };
}

describe("OverlayPage", () => {
  describe("on mobile", () => {
    test("renders as a page whose heading takes focus", async () => {
      isMobileRef.value = true;
      renderOverlay();

      const heading = page.getByRole("heading", { level: 1, name: "Units & region" });
      await expect.element(heading).toHaveFocus();
      await expect.element(page.getByText("Volume unit")).toBeVisible();
      await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
    });

    test("back leaves for the dashboard when there is no history to pop", async () => {
      isMobileRef.value = true;
      const screen = renderOverlay();
      const replace = vi.spyOn(screen.router, "replace");

      await page.getByRole("button", { name: "Back" }).click();

      expect(replace).toHaveBeenCalledWith({ name: "Dashboard" });
    });

    test("a form's way out is the same left button, named Close", async () => {
      isMobileRef.value = true;
      const screen = renderOverlay({ title: "New refill", eyebrow: "Refill", icon: "refill", dismiss: "close" });
      const replace = vi.spyOn(screen.router, "replace");

      // One line: the icon tile stands in for the eyebrow's text label.
      await expect.element(page.getByRole("heading", { level: 1, name: "New refill" })).toBeVisible();
      await expect.element(page.getByText("Refill", { exact: true })).not.toBeInTheDocument();
      await expect.element(page.getByRole("button", { name: "Back" })).not.toBeInTheDocument();
      await page.getByRole("button", { name: "Close" }).click();

      expect(replace).toHaveBeenCalledWith({ name: "Dashboard" });
    });

    test("tucks actions into a ⋯ menu beside the submit button", async () => {
      isMobileRef.value = true;
      const { onDelete } = withActions();

      await expect.element(page.getByRole("button", { name: "Save" })).toBeVisible();
      await expect.element(page.getByRole("button", { name: "Delete note" })).not.toBeInTheDocument();

      await page.getByRole("button", { name: "More actions" }).click();
      await page.getByRole("button", { name: "Delete note" }).click();

      expect(onDelete).toHaveBeenCalledOnce();
    });
  });

  describe("on desktop", () => {
    test("renders as a dialog named by the title", async () => {
      renderOverlay();

      const dialog = page.getByRole("dialog", { name: "Units & region" });
      await expect.element(dialog).toBeVisible();
      await expect.element(dialog.getByText("Volume unit")).toBeVisible();
    });

    test("shows actions as labelled header buttons and the submit button in the footer", async () => {
      const { onDelete } = withActions();
      const dialog = page.getByRole("dialog", { name: "Edit note" });

      await expect.element(dialog.getByRole("button", { name: "Save" })).toBeVisible();
      const footer = page.elementLocator(document.querySelector('[role="dialog"] [data-slot="footer"]')!);
      await expect.element(footer.getByRole("button", { name: "Save" })).toBeVisible();
      await expect.element(dialog.getByRole("button", { name: "More actions" })).not.toBeInTheDocument();
      await dialog.getByRole("button", { name: "Delete note" }).click();

      expect(onDelete).toHaveBeenCalledOnce();
    });

    test("close leaves for the dashboard when nothing sits behind it", async () => {
      const screen = renderOverlay();
      const replace = vi.spyOn(screen.router, "replace");

      await page.getByRole("button", { name: "Close" }).click();

      expect(replace).toHaveBeenCalledWith({ name: "Dashboard" });
    });
  });
});
