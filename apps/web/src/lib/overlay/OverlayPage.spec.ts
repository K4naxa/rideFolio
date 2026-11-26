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

function renderOverlay() {
  return renderWithApp(OverlayPage, {
    props: { title: "Units & region" },
    slots: { default: () => h("p", "Volume unit") },
  });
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
  });

  describe("on desktop", () => {
    test("renders as a dialog named by the title", async () => {
      renderOverlay();

      const dialog = page.getByRole("dialog", { name: "Units & region" });
      await expect.element(dialog).toBeVisible();
      await expect.element(dialog.getByText("Volume unit")).toBeVisible();
    });

    test("close leaves for the dashboard when nothing sits behind it", async () => {
      const screen = renderOverlay();
      const replace = vi.spyOn(screen.router, "replace");

      await page.getByRole("button", { name: "Close" }).click();

      expect(replace).toHaveBeenCalledWith({ name: "Dashboard" });
    });
  });
});
