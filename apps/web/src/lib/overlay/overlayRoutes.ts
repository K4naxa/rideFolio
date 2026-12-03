import { computed, nextTick, shallowRef } from "vue";
import {
  loadRouteLocation,
  type RouteLocationNormalized,
  type RouteLocationNormalizedLoaded,
  type RouteLocationRaw,
  type Router,
  useRoute,
  useRouter,
} from "vue-router";
import { mobileMediaQuery } from "@/lib/composables/useMediaQuery.ts";

/**
 * Overlay routes: everything behind `meta: { presentation: "overlay" }`.
 *
 * A route opts in with that one meta key and renders its content in
 * `OverlayPage`. This module owns the rest:
 *
 * - **Background.** The page an overlay was opened over, kept so desktop can
 *   go on rendering it behind the modal. A cold load or deep link has nothing
 *   behind it, so the dashboard stands in — the same place closing lands.
 * - **Close and back.** `close()` leaves the overlay entirely, however many
 *   overlay pages deep the user is; `back()` steps one page back.
 * - **Motion.** On mobile, entering, leaving and moving inside an overlay
 *   slides like a native stack, through the View Transitions API.
 *
 * `installOverlayRoutes(router)` wires it up once; components use
 * `useOverlay()` and `useRouteParam()`.
 */

type Direction = "forward" | "backward";

interface Background {
  route: RouteLocationNormalizedLoaded;
  /** History position of the background entry. Absent for the stand-in. */
  position?: number;
}

/** Shown behind a desktop overlay that has no page of its own to sit on. */
const FALLBACK_BACKGROUND: RouteLocationRaw = { name: "Dashboard" };

const background = shallowRef<Background | undefined>(undefined);

/** History position of the last committed navigation. */
let position = 0;
/** Set by `close()` when it has to replace instead of going back. */
let pendingDirection: Direction | undefined;
/** Ends the running view transition's DOM update. */
let finishUpdate: (() => void) | undefined;

export function isOverlayRoute(route: Pick<RouteLocationNormalized, "meta">): boolean {
  return route.meta.presentation === "overlay";
}

function historyPosition(): number {
  return (window.history.state?.position as number | undefined) ?? 0;
}

export function installOverlayRoutes(router: Router) {
  position = historyPosition();
  let nextBackground: Background | undefined;

  // Work out the background first, so a stand-in's lazy components are loaded
  // before anything renders it.
  router.beforeResolve(async (to, from) => {
    if (!isOverlayRoute(to)) {
      nextBackground = undefined;
    } else if (!isOverlayRoute(from)) {
      nextBackground = from.matched.length
        ? { route: from, position }
        : { route: await loadRouteLocation(router.resolve(FALLBACK_BACKGROUND)) };
    } else {
      nextBackground = background.value;
    }
  });

  router.beforeResolve((to, from) => startTransition(to, from));

  router.afterEach(async (_to, _from, failure) => {
    if (!failure) background.value = nextBackground;
    position = historyPosition();
    pendingDirection = undefined;
    await finishTransition();
  });
}

/*
  Motion runs on mobile only — the desktop modal brings its own — and only
  where the browser supports typed view transitions, which is how the CSS tells
  a push from a pop. Everywhere else the page swaps instantly.

  The guard holds the navigation until the browser has captured the old page,
  then lets it commit; `finishTransition` ends the update once Vue has rendered
  the new route, and the browser animates between the two snapshots.
*/
function startTransition(to: RouteLocationNormalized, from: RouteLocationNormalized) {
  if (!shouldAnimate(to, from)) return;
  const types = [direction()];

  return new Promise<void>((captured) => {
    document.startViewTransition({
      update: () =>
        new Promise<void>((rendered) => {
          finishUpdate = rendered;
          captured();
        }),
      types,
    });
  });
}

async function finishTransition() {
  const finish = finishUpdate;
  finishUpdate = undefined;
  if (!finish) return;
  await nextTick();
  finish();
}

function shouldAnimate(to: RouteLocationNormalized, from: RouteLocationNormalized): boolean {
  // A cold load just appears, and switching between ordinary pages stays instant.
  if (!from.matched.length) return false;
  if (!isOverlayRoute(to) && !isOverlayRoute(from)) return false;
  if (!window.matchMedia(mobileMediaQuery()).matches) return false;
  // The same component in the same router view is a re-render, not a push or pop. (notes create)
  if (
    to.matched[to.matched.length - 1]?.components?.default ===
    from.matched[from.matched.length - 1]?.components?.default
  )
    return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  return typeof ViewTransition !== "undefined" && "types" in ViewTransition.prototype;
}

/** Back in history reads as a pop; anything else as a push. */
function direction(): Direction {
  if (pendingDirection) return pendingDirection;
  return historyPosition() < position ? "backward" : "forward";
}

function close(router: Router) {
  const target = background.value;
  // Going back keeps history clean: the overlay entries become forward history.
  const steps = target?.position === undefined ? 0 : target.position - historyPosition();
  if (steps < 0) return router.go(steps);

  pendingDirection = "backward";
  return router.replace(target?.route.fullPath ?? FALLBACK_BACKGROUND);
}

function back(router: Router, fallback?: RouteLocationRaw) {
  if (window.history.state?.back) return router.back();
  if (!fallback) return close(router);

  pendingDirection = "backward";
  return router.replace(fallback);
}

export function useOverlay() {
  const router = useRouter();
  const route = useRoute();

  return {
    isOverlay: computed(() => isOverlayRoute(route)),
    /** The page behind the overlay. Undefined while no overlay is open. */
    backgroundRoute: computed(() => background.value?.route),
    /** Leaves the overlay, back to the page it was opened over. */
    close: () => close(router),
    /**
     * One step back in history. With no in-app history (a cold load or deep
     * link) it goes to `fallback` if given, otherwise out of the overlay.
     */
    back: (fallback?: RouteLocationRaw) => back(router, fallback),
  };
}

/**
 * A route param, resolved against the background page while an overlay is open.
 *
 * Opening an overlay replaces the live route — `/vehicles/123` becomes
 * `/refill/new` — so every `params.vehicleId` reader inside the background page
 * that desktop keeps rendering would go undefined. Handing that page's location
 * to its RouterView is not enough: vue-router resolves `useRoute()` from an
 * app-level singleton, while the `route` prop only picks which components
 * render, not the location they read.
 *
 * Self-gating: the background is set only while an overlay is open, so on an
 * ordinary page this is exactly `route.params[name]`.
 */
export function useRouteParam(name: string) {
  const route = useRoute();

  return computed(() => (route.params[name] ?? background.value?.route.params[name]) as string | undefined);
}
