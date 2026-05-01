import { useMediaQuery } from "@vueuse/core";

export function useIsMobile(breakpoint = 1024) {
  return useMediaQuery(`(max-width: ${breakpoint}px)`);
}
