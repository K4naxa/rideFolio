<script setup lang="ts" generic="T = unknown">
/**
 * AppSegmented — a small set of mutually exclusive choices, always visible.
 *
 * WHAT IT IS
 * The design's 22-use segmented control: a pill container on the elevated
 * surface, with an indicator that slides to the active trigger. Triggers are
 * uppercase mono at 10px, matching every other label in the design.
 *
 * USE IT FOR
 *  - Filtering a list in place — "ALL / REFILL / MAINTENANCE"
 *  - Switching a chart's range — "1M / 6M / 1Y"
 *  - A two- or three-state form toggle, with `grow` to fill the field width
 *
 * DO NOT USE IT FOR
 *  - More than about five options, or long labels. Uppercase mono is wide and
 *    the control does not wrap; use USelect once it stops fitting on mobile.
 *  - Navigation between routes. This is a value control — it emits a model
 *    update, it does not move the user. Use UTabs or real links for that.
 *  - Actions. A segment is a state, not a verb; use UButton.
 *
 * RELATION TO PillTabs
 * `components/ui/PillTabs.vue` exists because Nuxt UI's own tab selection will
 * not carry boolean values — it needs a middleman to transcribe them. This
 * component keeps that property: `T` is generic and `defineModel<T>` round-trips
 * the value untouched, so `true`/`false` work as segment values. The
 * interaction logic here is adapted from PillTabs; it is the same control in
 * the new visual language.
 *
 * ACCESSIBILITY
 * Implements the tablist roving-tabindex pattern: only the active trigger is
 * in the tab order, and arrow keys move between them, skipping disabled ones.
 * Because the labels render uppercase via CSS rather than in the markup,
 * screen readers still announce the original casing of `item.label`.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";

export interface SegmentedItem<T> {
  label: string;
  value: T;
  disabled?: boolean;
}

const props = withDefaults(
  defineProps<{
    items: SegmentedItem<T>[];
    /** Stretch triggers to equal width — for a full-width form toggle. */
    grow?: boolean;
  }>(),
  { grow: false },
);

const model = defineModel<T>();

const listRef = ref<HTMLElement | null>(null);
/** Gates the slide transition so the indicator does not fly in on first paint. */
const ready = ref(false);
const indicatorStyle = ref<Record<string, string>>({ opacity: "0" });

const activeIndex = computed(() => props.items.findIndex((item) => item.value === model.value));

function triggers() {
  return listRef.value?.querySelectorAll<HTMLElement>("[data-segment]");
}

/** Measures the active trigger and moves the indicator over it. */
function moveIndicator() {
  const el = triggers()?.[activeIndex.value];
  if (!el) {
    // No match — hide rather than parking the indicator on the wrong segment.
    indicatorStyle.value = { opacity: "0" };
    return;
  }
  indicatorStyle.value = {
    width: `${el.offsetWidth}px`,
    translate: `${el.offsetLeft}px 0`,
    opacity: "1",
  };
}

function select(item: SegmentedItem<T>) {
  if (!item.disabled) model.value = item.value;
}

function onKeydown(event: KeyboardEvent, index: number) {
  const dir =
    event.key === "ArrowRight" || event.key === "ArrowDown"
      ? 1
      : event.key === "ArrowLeft" || event.key === "ArrowUp"
        ? -1
        : 0;
  if (!dir) return;
  event.preventDefault();

  // Wrap around, stepping over disabled items.
  const count = props.items.length;
  let next = index;
  for (let i = 0; i < count; i++) {
    next = (next + dir + count) % count;
    if (!props.items[next]?.disabled) break;
  }
  triggers()?.[next]?.focus();
  select(props.items[next]!);
}

watch([activeIndex, () => props.items.length, () => props.grow], async () => {
  await nextTick();
  moveIndicator();
});

let observer: ResizeObserver | undefined;

onMounted(async () => {
  await nextTick();
  moveIndicator();
  requestAnimationFrame(() => (ready.value = true));

  // Label widths change with container width and font loading; re-measure.
  if (typeof ResizeObserver !== "undefined" && listRef.value) {
    observer = new ResizeObserver(() => moveIndicator());
    observer.observe(listRef.value);
  }
});

onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
  <div
    ref="listRef"
    role="tablist"
    aria-orientation="horizontal"
    class="bg-elevated border-default relative flex rounded-lg border p-1 select-none"
    :class="props.grow ? 'w-full' : 'w-fit'"
  >
    <span
      aria-hidden="true"
      class="bg-accented absolute inset-y-1 left-0 rounded-md"
      :class="ready ? 'transition-[translate,width] duration-200 ease-out' : ''"
      :style="indicatorStyle"
    />

    <button
      v-for="(item, index) in props.items"
      :key="index"
      type="button"
      data-segment
      role="tab"
      :aria-selected="index === activeIndex"
      :tabindex="index === activeIndex ? 0 : -1"
      :disabled="item.disabled"
      class="focus-visible:ring-primary/50 relative z-1 inline-flex items-center justify-center gap-2 rounded-md px-3 py-2 font-mono text-2xs font-medium tracking-wider whitespace-nowrap uppercase transition-colors focus:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50"
      :class="[
        index === activeIndex ? 'text-highlighted' : 'text-dimmed hover:text-default',
        props.grow ? 'flex-1' : 'flex-initial',
      ]"
      @click="select(item)"
      @keydown="onKeydown($event, index)"
    >
      {{ item.label }}
    </button>
  </div>
</template>
