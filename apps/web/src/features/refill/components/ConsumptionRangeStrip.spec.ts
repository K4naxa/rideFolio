import { describe, expect, test } from "vitest";
import { renderWithApp } from "@/test/renderWithApp.ts";
import ConsumptionRangeStrip from "@/features/refill/components/ConsumptionRangeStrip.vue";
import { buildRangeStrip, type RangeStripModel } from "@/features/refill/lib/consumption-stats";

/** A clean ten-refill history, so every render starts from a real model. */
const HISTORY = [5.8, 6.0, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.8, 7.0];

function renderStrip(
  model: RangeStripModel = buildRangeStrip(HISTORY, 6.4)!,
  props: Record<string, unknown> = {},
) {
  const screen = renderWithApp(ConsumptionRangeStrip, {
    props: { model, unit: "L/100km", ...props },
  });
  const svg = screen.container.querySelector("svg")!;
  return { screen, svg, model };
}

/** Percentage attributes come back as strings ("42.5%"); compare them as numbers. */
const pct = (el: Element | null, attr: string) => Number.parseFloat(el!.getAttribute(attr)!);

describe("ConsumptionRangeStrip", () => {
  describe("Rendering", () => {
    test("draws the track, band, median and marker", () => {
      const { svg } = renderStrip();

      expect(svg.querySelector(".strip-track")).not.toBeNull();
      expect(svg.querySelector(".strip-band")).not.toBeNull();
      expect(svg.querySelector(".strip-median")).not.toBeNull();
      expect(svg.querySelector(".strip-marker")).not.toBeNull();
    });

    test("positions the band, median and marker at their model percentages", () => {
      const { svg, model } = renderStrip();

      expect(pct(svg.querySelector(".strip-band"), "x")).toBeCloseTo(model.band.fromPct, 4);
      expect(pct(svg.querySelector(".strip-band"), "width")).toBeCloseTo(
        model.band.toPct - model.band.fromPct,
        4,
      );
      expect(pct(svg.querySelector(".strip-median"), "x")).toBeCloseTo(model.median.pct, 4);
      expect(pct(svg.querySelector(".strip-marker"), "x")).toBeCloseTo(model.current.pct, 4);
    });

    test("stretches to its container rather than to a fixed width", () => {
      const { svg } = renderStrip();

      expect(svg.getAttribute("width")).toBe("100%");
      // A viewBox would scale the bar heights and dot radii along with the width.
      expect(svg.getAttribute("viewBox")).toBeNull();
    });

    test("renders one dot per plotted refill", () => {
      const { svg, model } = renderStrip();

      expect(svg.querySelectorAll(".strip-dots circle")).toHaveLength(model.dots.length);
    });

    test("prints no figures — the card shows the number and the popover the rest", () => {
      const { svg } = renderStrip();

      // The marker used to repeat the value the card already shows in 32px.
      expect(svg.querySelectorAll("text")).toHaveLength(0);
    });
  });

  describe("Legend", () => {
    test("names the three marks", () => {
      const { screen } = renderStrip();
      const labels = [...screen.container.querySelectorAll(".strip-legend li")].map((li) =>
        li.textContent!.trim(),
      );

      expect(labels).toEqual(["Typical", "Median", "This"]);
    });

    test("gives each entry a swatch shaped like the mark it names", () => {
      const { screen } = renderStrip();

      expect(screen.container.querySelector(".swatch--band")).not.toBeNull();
      expect(screen.container.querySelector(".swatch--median")).not.toBeNull();
      expect(screen.container.querySelector(".swatch--marker")).not.toBeNull();
    });

    test("paints the band swatch over the track, exactly as the strip does", () => {
      const { screen, svg } = renderStrip();
      const swatch = getComputedStyle(screen.container.querySelector(".swatch--band")!);
      const trackFill = getComputedStyle(svg.querySelector(".strip-track")!).fill;
      const bandFill = getComputedStyle(svg.querySelector(".strip-band")!).fill;

      // The band tint is translucent and never seen against anything but the
      // track. A swatch tinting the card directly renders a different colour
      // from the mark it names, so it has to rebuild the same two layers.
      expect(swatch.backgroundColor).toBe(trackFill);
      expect(swatch.backgroundImage).toBe(`linear-gradient(${bandFill}, ${bandFill})`);
    });

    test("is present in the compact variant too", () => {
      const { screen } = renderStrip(undefined, { variant: "compact" });

      expect(screen.container.querySelectorAll(".strip-legend li")).toHaveLength(3);
    });

    test("is hidden from screen readers, which get the full description instead", () => {
      const { screen } = renderStrip();

      expect(screen.container.querySelector(".strip-legend")!.getAttribute("aria-hidden")).toBe(
        "true",
      );
    });
  });

  describe("Compact variant", () => {
    test("drops the distribution dots", () => {
      const { svg } = renderStrip(undefined, { variant: "compact" });

      expect(svg.querySelectorAll(".strip-dots circle")).toHaveLength(0);
    });

    test("keeps the track, band, median and marker", () => {
      const { svg } = renderStrip(undefined, { variant: "compact" });

      expect(svg.querySelector(".strip-band")).not.toBeNull();
      expect(svg.querySelector(".strip-median")).not.toBeNull();
      expect(svg.querySelector(".strip-marker")).not.toBeNull();
    });

    test("is shorter than the full variant", () => {
      const compact = renderStrip(undefined, { variant: "compact" }).svg;
      const full = renderStrip().svg;

      expect(Number(compact.getAttribute("height"))).toBeLessThan(
        Number(full.getAttribute("height")),
      );
    });
  });

  describe("Accessibility", () => {
    test("describes the statistics rather than the geometry", () => {
      const { svg } = renderStrip();
      const label = svg.getAttribute("aria-label")!;

      expect(svg.getAttribute("role")).toBe("img");
      expect(label).toContain("Consumption 6.4 L/100km");
      // Type-7 quartiles of HISTORY: Q1 6.125, median 6.35, Q3 6.575.
      expect(label).toContain("Typical range 6.1 to 6.6");
      expect(label).toContain("median 6.3");
      expect(label).toContain("across 10 refills");
    });

    test("calls out a refill that falls outside the typical range", () => {
      const { svg } = renderStrip(buildRangeStrip(HISTORY, 12)!);

      expect(svg.getAttribute("aria-label")).toContain("outside the typical range");
    });

    test("stays silent about outlier status for an ordinary refill", () => {
      const { svg } = renderStrip();

      expect(svg.getAttribute("aria-label")).not.toContain("outside the typical range");
    });
  });

  describe("Animation", () => {
    test("renders settled by default", () => {
      const { svg } = renderStrip();

      expect(svg.classList.contains("range-strip--animate")).toBe(false);
    });

    test("opts in via the animate prop and anchors the band on the median", () => {
      const { svg, model } = renderStrip(undefined, { animate: true });

      expect(svg.classList.contains("range-strip--animate")).toBe(true);

      const expected =
        ((model.median.pct - model.band.fromPct) / (model.band.toPct - model.band.fromPct)) * 100;
      expect(Number.parseFloat(svg.style.getPropertyValue("--band-origin"))).toBeCloseTo(
        expected,
        4,
      );
    });
  });

  describe("Edge cases", () => {
    test("keeps an outlying refill's marker on the track", () => {
      const { svg } = renderStrip(buildRangeStrip(HISTORY, 12)!);
      const marker = pct(svg.querySelector(".strip-marker"), "x");

      expect(marker).toBeGreaterThanOrEqual(0);
      expect(marker).toBeLessThanOrEqual(100);
    });

    test("survives a history where every refill came out identical", () => {
      const flat = Array.from({ length: 10 }, () => 6.3);
      const { svg } = renderStrip(buildRangeStrip(flat, 6.3)!);

      // A zero-width band must not produce NaN geometry.
      expect(pct(svg.querySelector(".strip-band"), "width")).toBe(0);
      expect(pct(svg.querySelector(".strip-marker"), "x")).toBeCloseTo(50, 4);
    });
  });
});
