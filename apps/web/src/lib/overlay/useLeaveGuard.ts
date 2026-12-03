import { ref, toValue, type MaybeRefOrGetter } from "vue";
import { onBeforeRouteLeave } from "vue-router";
import { useEventListener } from "@vueuse/core";

/**
 * Asks before a route with unsaved changes is left.
 *
 * Every way out of an overlay is a navigation (‹, X, Esc, a backdrop click,
 * browser back, a sidebar link), so one `onBeforeRouteLeave` covers them all.
 * While `dirty`, the guard holds the navigation on a promise and opens the
 * prompt; `discard()` lets it through, `stay()` cancels it (vue-router restores
 * the URL itself). Saving is the form's own submit button, not the prompt's.
 *
 * A form calls `markClean()` after it saves, so its own close goes through.
 * Closing the tab gets the browser's prompt instead; it cannot be styled.
 */
export function useLeaveGuard(dirty: MaybeRefOrGetter<boolean>) {
  const open = ref(false);
  let settle: ((leave: boolean) => void) | undefined;

  function finish(leave: boolean) {
    open.value = false;
    settle?.(leave);
    settle = undefined;
  }

  onBeforeRouteLeave(() => {
    if (!toValue(dirty)) return true;
    // A second attempt while the prompt is up replaces the first.
    settle?.(false);
    open.value = true;
    return new Promise<boolean>((resolve) => (settle = resolve));
  });

  useEventListener(window, "beforeunload", (event: BeforeUnloadEvent) => {
    if (toValue(dirty)) event.preventDefault();
  });

  return { open, stay: () => finish(false), discard: () => finish(true) };
}
