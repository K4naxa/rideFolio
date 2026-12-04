import { onBeforeUnmount, onMounted, ref, type Ref } from "vue";

/**
 * Scrollspy for a table of contents: the active section is the last one whose
 * top has passed `offset` px from the top of the viewport. At the very bottom
 * of the page the last section wins, so a short final section can still light up.
 */
export function useActiveSection(ids: Ref<string[]>, offset = 120) {
  const active = ref<string | null>(null);
  let frame = 0;

  function measure() {
    frame = 0;
    const list = ids.value;
    if (!list.length) return;
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    if (atBottom) {
      active.value = list[list.length - 1] ?? null;
      return;
    }
    let current: string | null = list[0] ?? null;
    for (const id of list) {
      const el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top - offset <= 0) current = id;
    }
    active.value = current;
  }

  function onScroll() {
    if (!frame) frame = requestAnimationFrame(measure);
  }

  onMounted(() => {
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    requestAnimationFrame(measure);
  });
  onBeforeUnmount(() => {
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onScroll);
    if (frame) cancelAnimationFrame(frame);
  });

  return active;
}
