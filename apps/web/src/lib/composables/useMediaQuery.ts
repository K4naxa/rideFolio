import { useMediaQuery } from "@vueuse/core";

/** At or below this width the app uses its mobile layout. */
export const MOBILE_BREAKPOINT = 1024;

/** The media query behind `useIsMobile`, for code that runs outside a component. */
export function mobileMediaQuery(breakpoint = MOBILE_BREAKPOINT) {
  return `(max-width: ${breakpoint}px)`;
}

export function useIsMobile(breakpoint = MOBILE_BREAKPOINT) {
  return useMediaQuery(mobileMediaQuery(breakpoint));
}
