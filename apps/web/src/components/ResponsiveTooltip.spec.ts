import { afterEach, describe, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { h } from "vue";
import { renderWithApp } from "@/test/renderWithApp.ts";
import ResponsiveTooltip from "@/components/ResponsiveTooltip.vue";
import ResponsiveDetails from "@/components/ResponsiveDetails.vue";

// A real ref, so the component's `v-if="!isMobile"` unwraps it in the template.
const { isMobileRef } = await vi.hoisted(async () => {
  const { ref } = await import("vue");
  return { isMobileRef: ref(false) };
});

vi.mock("@/lib/composables/useMediaQuery.ts", () => ({ useIsMobile: () => isMobileRef }));

afterEach(() => {
  isMobileRef.value = false;
});

function renderTooltip(props: Record<string, unknown> = {}) {
  return renderWithApp(ResponsiveTooltip, {
    props: { title: "How this compares", ...props },
    slots: {
      trigger: () => h("button", { type: "button" }, "Explain"),
      default: () => h("p", "Half of the refills land inside the typical range."),
    },
  });
}

const trigger = () => page.getByRole("button", { name: "Explain" });
const body = () => page.getByText("Half of the refills land inside the typical range.");

describe("ResponsiveTooltip", () => {
  describe("Desktop", () => {
    test("keeps the content closed until the trigger is activated", async () => {
      renderTooltip();

      await expect.element(trigger()).toBeVisible();
      await expect.element(body()).not.toBeInTheDocument();
    });

    test("opens a popover on click", async () => {
      renderTooltip();

      await trigger().click();

      await expect.element(body()).toBeVisible();
    });

    test("shows the title above the content", async () => {
      renderTooltip();

      await trigger().click();

      await expect.element(page.getByText("How this compares")).toBeVisible();
    });

    test("does not render a drawer", async () => {
      const { container } = renderTooltip();

      await trigger().click();

      expect(container.ownerDocument.querySelector("[data-vaul-drawer]")).toBeNull();
    });
  });

  describe("Mobile", () => {
    test("opens a drawer on click, since hover does not exist on touch", async () => {
      isMobileRef.value = true;
      const { container } = renderTooltip();

      await trigger().click();

      await expect.element(body()).toBeVisible();
      expect(container.ownerDocument.querySelector("[data-vaul-drawer]")).not.toBeNull();
    });

    test("carries the title as the drawer heading", async () => {
      isMobileRef.value = true;
      renderTooltip();

      await trigger().click();

      await expect.element(page.getByText("How this compares")).toBeVisible();
    });

    // Regression: the refill hero hardcoded `nested`, and a nested drawer with no
    // DrawerRoot above it throws on setup — which blanked the mobile success page.
    test("mounts outside a drawer without nesting", async () => {
      isMobileRef.value = true;
      renderTooltip();

      await trigger().click();

      await expect.element(body()).toBeVisible();
    });

    test("stacks onto an enclosing ResponsiveDetails drawer", async () => {
      isMobileRef.value = true;
      renderWithApp(ResponsiveDetails, {
        props: { open: true, title: "Refill" },
        slots: {
          body: () =>
            h(
              ResponsiveTooltip,
              { title: "How this compares" },
              {
                trigger: () => h("button", { type: "button" }, "Explain"),
                default: () => h("p", "Half of the refills land inside the typical range."),
              },
            ),
        },
      });

      await trigger().click();

      await expect.element(body()).toBeVisible();
      expect(document.querySelectorAll("[data-vaul-drawer]")).toHaveLength(2);
    });
  });

  describe("Controlled open", () => {
    test("respects an externally provided open state", async () => {
      renderTooltip({ open: true });

      await expect.element(body()).toBeVisible();
    });
  });
});
