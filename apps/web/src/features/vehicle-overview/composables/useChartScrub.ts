import { ref, watch, type Ref } from "vue";

type PointerLike = Pick<PointerEvent, "pointerType" | "pointerId" | "clientX"> & {
  currentTarget: EventTarget | null;
};

/**
 * Scrubbing in place of tooltips, shared by the overview chart cards.
 *
 * A mouse selects on hover. Touch and pen select on press and follow the drag;
 * the pointer is captured so the drag keeps tracking past the marks, and the
 * SVG's `touch-action: pan-y` leaves vertical page scroll to the browser. Lifting,
 * leaving, or the browser cancelling the gesture (iOS does this when it takes a
 * vertical flick for itself) clears the selection.
 *
 * `indexAt` maps an x offset inside the chart, in CSS px, to a data index.
 */
export function useChartScrub(count: Ref<number>, indexAt: (x: number) => number) {
  const selected = ref<number | null>(null);
  let dragging = false;

  const clamp = (index: number) => Math.min(Math.max(index, 0), count.value - 1);

  function selectAt(event: PointerLike) {
    if (count.value === 0) return;
    const target = event.currentTarget as Element | null;
    const left = target?.getBoundingClientRect().left ?? 0;
    selected.value = clamp(indexAt(event.clientX - left));
  }

  function reset() {
    dragging = false;
    selected.value = null;
  }

  // A new range or dataset makes the old index point at a different mark.
  watch(count, reset);

  const handlers = {
    pointerdown(event: PointerLike) {
      if (event.pointerType !== "mouse") {
        dragging = true;
        (event.currentTarget as Element | null)?.setPointerCapture?.(event.pointerId);
      }
      selectAt(event);
    },
    pointermove(event: PointerLike) {
      if (event.pointerType === "mouse" || dragging) selectAt(event);
    },
    pointerup(event: PointerLike) {
      if (event.pointerType !== "mouse") reset();
    },
    pointerleave: reset,
    pointercancel: reset,
    blur: reset,
    keydown(event: Pick<KeyboardEvent, "key" | "preventDefault">) {
      if (count.value === 0) return;
      const last = count.value - 1;
      const current = selected.value;

      switch (event.key) {
        case "ArrowLeft":
          selected.value = current === null ? last : clamp(current - 1);
          break;
        case "ArrowRight":
          selected.value = current === null ? last : clamp(current + 1);
          break;
        case "Home":
          selected.value = 0;
          break;
        case "End":
          selected.value = last;
          break;
        case "Escape":
          if (current === null) return;
          selected.value = null;
          break;
        default:
          return;
      }
      event.preventDefault();
    },
  };

  return { selected, handlers };
}
