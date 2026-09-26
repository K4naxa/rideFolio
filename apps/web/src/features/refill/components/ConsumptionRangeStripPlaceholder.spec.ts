import { describe, expect, test } from "vitest";
import { renderWithApp } from "@/test/renderWithApp.ts";
import ConsumptionRangeStripPlaceholder from "@/features/refill/components/ConsumptionRangeStripPlaceholder.vue";
import ConsumptionRangeStrip from "@/features/refill/components/ConsumptionRangeStrip.vue";
import { buildRangeStrip } from "@/features/refill/lib/consumption-stats";

function renderPlaceholder(props: Record<string, unknown> = {}) {
  const screen = renderWithApp(ConsumptionRangeStripPlaceholder, {
    props: { status: "insufficient", refillsNeeded: 3, ...props },
  });
  return { screen, svg: screen.container.querySelector("svg")! };
}

describe("ConsumptionRangeStripPlaceholder", () => {
  describe("Insufficient history", () => {
    test("says how many more refills are needed", () => {
      const { screen } = renderPlaceholder({ refillsNeeded: 3 });

      expect(screen.container.textContent).toContain("Typical range after 3 more refills");
    });

    test("says refill, singular, when only one is left", () => {
      const { screen } = renderPlaceholder({ refillsNeeded: 1 });

      expect(screen.container.textContent).toContain("1 more refill");
      expect(screen.container.textContent).not.toContain("1 more refills");
    });

    test("shows only the count in the compact variant", () => {
      const { screen } = renderPlaceholder({ refillsNeeded: 3, variant: "compact" });

      expect(screen.container.textContent).toContain("3 more refills");
      expect(screen.container.textContent).not.toContain("Typical range after");
    });
  });

  describe("Other states", () => {
    test("names the loading state and pulses", () => {
      const { screen } = renderPlaceholder({ status: "loading" });
      const root = screen.container.querySelector("[data-status='loading']")!;

      expect(screen.container.textContent).toContain("Loading history");
      expect(root.classList.contains("animate-pulse")).toBe(true);
    });

    test("names the failure state without pulsing", () => {
      const { screen } = renderPlaceholder({ status: "unavailable" });
      const root = screen.container.querySelector("[data-status='unavailable']")!;

      expect(screen.container.textContent).toContain("Range unavailable");
      expect(root.classList.contains("animate-pulse")).toBe(false);
    });

    test("does not promise a refill count it cannot know", () => {
      const { screen } = renderPlaceholder({ status: "unavailable", refillsNeeded: 3 });

      expect(screen.container.textContent).not.toContain("3");
    });
  });

  describe("Honesty", () => {
    test("draws an empty track and nothing that could read as data", () => {
      const { svg } = renderPlaceholder();

      expect(svg.querySelectorAll("rect")).toHaveLength(1);
      // No band, median, marker or distribution — a placeholder that mimicked
      // the real shape would read as a statistical claim.
      expect(svg.querySelector(".strip-band")).toBeNull();
      expect(svg.querySelector(".strip-marker")).toBeNull();
      expect(svg.querySelectorAll("circle")).toHaveLength(0);
    });
  });

  describe("Accessibility", () => {
    test("gives a screen reader the reason in full", () => {
      const { svg } = renderPlaceholder({ refillsNeeded: 3 });

      expect(svg.getAttribute("role")).toBe("img");
      expect(svg.getAttribute("aria-label")).toContain("Not enough history");
      expect(svg.getAttribute("aria-label")).toContain("3 more refills");
    });

    test("hides the abbreviated caption from screen readers", () => {
      const { screen } = renderPlaceholder();
      const caption = screen.container.querySelector(".mono-label")!;

      expect(caption.getAttribute("aria-hidden")).toBe("true");
    });
  });

  describe("Footprint", () => {
    // The card reserves half its width for the strip; a height change here
    // would reflow the modal the moment the vehicle's series lands.
    test.each(["full", "compact"] as const)("matches the real strip's height (%s)", (variant) => {
      const placeholder = renderPlaceholder({ variant }).svg;
      const real = renderWithApp(ConsumptionRangeStrip, {
        props: { model: buildRangeStrip([5.8, 6, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6], 6.4)!, variant },
      }).container.querySelector("svg")!;

      expect(placeholder.getAttribute("height")).toBe(real.getAttribute("height"));
    });

    test("stretches to its container like the real strip", () => {
      const { svg } = renderPlaceholder();

      expect(svg.getAttribute("width")).toBe("100%");
      expect(svg.getAttribute("viewBox")).toBeNull();
    });
  });
});
