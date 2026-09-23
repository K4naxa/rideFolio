import { defineStore } from "pinia";
import { ref } from "vue";

export type ThemeType = "light" | "dark" | "system";

export const useThemeStore = defineStore("theme", () => {
  const theme = ref<ThemeType>((localStorage.getItem("theme") as ThemeType) || "system");

  const resolvedTheme = ref<"light" | "dark">("light");
  const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

  /** Swaps the theme class on <html>. */
  const commitTheme = (resolved: "light" | "dark") => {
    const root = document.documentElement;
    root.classList.remove("light", "dark");
    root.classList.add(resolved);
    resolvedTheme.value = resolved;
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
  };
});
