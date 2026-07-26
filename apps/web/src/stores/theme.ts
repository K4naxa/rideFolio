import { defineStore } from "pinia";
import { ref } from "vue";

export type ThemeType = "light" | "dark" | "system";

/**
 * Snapshot of the theme tokens that canvas renderers (ECharts) need.
 *
 * ECharts draws to a canvas, so it cannot use CSS classes or `var()` — it needs
 * literal color strings, re-read every time the `.dark` class flips.
 *
 * Two constraints on which tokens are safe to expose here:
 *
 *  1. `getComputedStyle` substitutes `var()` but does NOT evaluate `color-mix()`.
 *     So `--ui-border` comes back as the literal string
 *     "color-mix(in srgb, #11100f 12%, transparent)", which canvas parses
 *     inconsistently across browsers. Only expose tokens that bottom out in a hex.
 *  2. A token that does not exist returns "" — silently, with no error. ECharts
 *     then falls back to black. Every name below must exist in main.css.
 *
 * Available and hex-safe (see main.css §3):
 *   --ui-primary            bone-700 light / bone-300 dark
 *   --ui-bg  --ui-bg-muted  --ui-bg-elevated  --ui-bg-accented
 *   --ui-text  --ui-text-highlighted  --ui-text-toned
 *   --ui-text-muted  --ui-text-dimmed
 *   --color-ash-*  --color-bone-*  --color-sage-*  --color-clay-*  --color-olive-*
 *
 * NOT safe: --ui-border, --ui-border-muted, --ui-border-accented (color-mix).
 */
function readThemeColors() {
  const style = getComputedStyle(document.documentElement);
  const v = (token: string) => style.getPropertyValue(token).trim();

  // Deliberately minimal: every key here has a consumer. The previous version
  // tracked six tokens of which four were never read by any chart.
  return {
    /** Series stroke + area gradient. bone-700 on light, bone-300 on dark. */
    primary: v("--ui-primary"),
    /** Axis labels and the tooltip axis pointer. */
    textMuted: v("--ui-text-muted"),
    /** Split lines — the design keeps grid rules a step below label contrast. */
    textDimmed: v("--ui-text-dimmed"),
  };
}

export type ThemeColors = ReturnType<typeof readThemeColors>;

export const useThemeStore = defineStore("theme", () => {
  const theme = ref<ThemeType>((localStorage.getItem("theme") as ThemeType) || "system");

  const resolvedTheme = ref<"light" | "dark">("light");
  const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

  const colors = ref<ThemeColors>(readThemeColors());

  /**
   * Swaps the theme class on <html> and re-reads the tokens.
   *
   * The re-read happens here rather than in a `watch` on `resolvedTheme` because
   * the tokens are class-scoped: they only resolve to dark values once `.dark`
   * is on the element. Reading synchronously right after the class swap means
   * charts can never observe a stale palette — including on first paint, where
   * a watcher would not fire at all if the resolved theme happened to be light.
   */
  const commitTheme = (resolved: "light" | "dark") => {
    const root = document.documentElement;
    root.classList.remove("light", "dark");
    root.classList.add(resolved);
    resolvedTheme.value = resolved;
    colors.value = readThemeColors();
  };

  const getResolvedTheme = (): "light" | "dark" => {
    if (theme.value === "system") {
      return mediaQuery.matches ? "dark" : "light";
    }
    return theme.value;
  };

  // Apply theme with a smooth transition
  const applyTheme = (withTransition = false) => {
    const resolved = getResolvedTheme();
    const root = document.documentElement;

    if (withTransition) {
      // Use View Transitions API if available for ultra-smooth transitions
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if ("startViewTransition" in document && (document as any).startViewTransition) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (document as any).startViewTransition(() => commitTheme(resolved));
      } else {
        // Fallback to CSS transitions
        root.classList.add("theme-transitioning");

        // Use requestAnimationFrame for better timing
        requestAnimationFrame(() => commitTheme(resolved));

        // Remove the transition class after animation completes
        setTimeout(() => {
          root.classList.remove("theme-transitioning");
        }, 250);
      }
    } else {
      // No transition on an initial load
      commitTheme(resolved);
    }
  };

  const setTheme = (newTheme: ThemeType) => {
    theme.value = newTheme;
    localStorage.setItem("theme", newTheme);
    applyTheme(false); // with transition when the user changes theme
  };

  const handleSystemThemeChange = () => {
    if (theme.value === "system") {
      applyTheme(true); // WITH transition on system change
    }
  };

  const initialize = () => {
    applyTheme(false); // NO transition on an initial load
    mediaQuery.addEventListener("change", handleSystemThemeChange);
  };

  const cleanup = () => {
    mediaQuery.removeEventListener("change", handleSystemThemeChange);
  };

  return {
    theme,
    resolvedTheme,
    setTheme,
    initialize,
    cleanup,

    colors,
  };
});
