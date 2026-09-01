import { computed, readonly, ref, shallowRef } from "vue";
import {
  loadRouteLocation,
  type RouteLocationNormalizedGeneric,
  type RouteLocationNormalizedLoaded,
  type Router,
  useRouter,
} from "vue-router";

export type NavigationTransition = "nav-push" | "nav-pop" | "nav-none";
const transition = ref<NavigationTransition>("nav-none");

/**
 * The page a stack route was opened from. Desktop keeps rendering it behind
 * the modal, which is what preserves its state: the main RouterView is handed
 * the same location it already had, so Vue reuses the very same component
 * instance rather than mounting a new one.
 *
 * Null on a cold load or a deep link — there is genuinely nothing behind, and
 * the stack route falls back to rendering as a full page.
 */
const backgroundRoute = shallowRef<RouteLocationNormalizedLoaded | undefined>(undefined);

function historyPosition(): number {
  return (window.history.state?.position as number | undefined) ?? 0;
}

export function installNavigationTransition(router: Router) {
  let previous = historyPosition();

  /*
    `afterEach` runs once the navigation is confirmed but before Vue flushes
    the re-render, so the name written here is in place for the transition it
    describes.
  */
  router.afterEach((to, from) => {
    const current = historyPosition();
    const delta = current - previous;
    previous = current;

    // Tab-to-tab moves keep their instant swap. Only a stacked page animates,
    // and only once it has somewhere to animate from — a cold load or deep
    // link into the form should just be there.
    if ((!to.meta.isForm && !from.meta.isForm) || !from.name) {
      transition.value = "nav-none";
      return;
    }

    transition.value = delta < 0 ? "nav-pop" : "nav-push";
  });

  router.afterEach((to, from) => {
    if (!to.meta.isForm) {
      backgroundRoute.value = undefined;
      return;
    }
    if (!from.meta.isForm && from.name) backgroundRoute.value = from;
  });
}

export const useResponsiveFormNavigation = (router: Router) => {
  function goBack() {
    console.log("goBack");
    if (window.history.state?.back) router.back();
    else router.replace({ name: "Dashboard" });
  }

  return {
    goBack,
  };
};
export function useNavigationTransition() {
  return { transition: readonly(transition) };
}

export function useStackRoute() {
  return {
    backgroundRoute: backgroundRoute,
  };
}
