/**
 * Prevents Reka UI dialogs (UModal / UDrawer) from dismissing when the user
 * interacts with browser-extension overlays (AnonAddy, 1Password, Grammarly,
 * Google Translate, etc.).
 *
 * Why: extensions inject DOM nodes outside the dialog's subtree, so Reka's
 * `pointer-down-outside` / `interact-outside` / `focus-outside` listeners treat
 * those clicks as a dismiss signal — even when the extension overlay is
 * visually sitting *on top of* the modal.
 *
 * Strategy:
 *   1. If the event target lives inside a ShadowRoot, treat it as an extension.
 *   2. If the click coordinates fall inside the topmost open dialog's bounding
 *      rect, treat it as an extension overlay covering our content.
 *   In both cases we cancel the dismiss via `event.preventDefault()`.
 */

type RekaOutsideEvent = {
  detail: { originalEvent: Event };
  preventDefault: () => void;
};

function isInsideTopDialog(originalEvent: Event): boolean {
  if (!(originalEvent instanceof PointerEvent) && !(originalEvent instanceof MouseEvent)) {
    return false;
  }
  const dialogs = document.querySelectorAll<HTMLElement>('[role="dialog"][data-state="open"]');
  const top = dialogs[dialogs.length - 1];
  if (!top) return false;
  const rect = top.getBoundingClientRect();
  return (
    originalEvent.clientX >= rect.left &&
    originalEvent.clientX <= rect.right &&
    originalEvent.clientY >= rect.top &&
    originalEvent.clientY <= rect.bottom
  );
}

function isFromShadowRoot(target: EventTarget | null): boolean {
  if (!(target instanceof Node)) return false;
  return target.getRootNode() instanceof ShadowRoot;
}

export function useExtensionSafeDismiss() {
  function guard(event: RekaOutsideEvent) {
    const original = event.detail.originalEvent;
    if (isFromShadowRoot(original.target) || isInsideTopDialog(original)) {
      event.preventDefault();
    }
  }

  return {
    onPointerDownOutside: guard,
    onInteractOutside: guard,
    onFocusOutside: guard,
  };
}
