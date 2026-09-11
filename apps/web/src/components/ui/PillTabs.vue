<!-- PillTabs.vue -->
<script setup lang="ts" generic="T = unknown">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";

export interface PillTabItem<T> {
  label: string;
  value: T;
  disabled?: boolean;
}

const props = withDefaults(
  defineProps<{
    items: PillTabItem<T>[];
    /** Stretch triggers to equal width — nice for a two-state form toggle. */
    grow?: boolean;
  }>(),
  { grow: false },
);

const model = defineModel<T>();

const listRef = ref<HTMLElement | null>(null);
const ready = ref(false);

const activeIndex = computed(() => props.items.findIndex((item) => item.value === model.value));

const indicatorStyle = ref<Record<string, string>>({ opacity: "0" });

function triggers() {
  return listRef.value?.querySelectorAll<HTMLElement>("[data-pill-trigger]");
}

function moveIndicator() {
  const el = triggers()?.[activeIndex.value];
  if (!el) {
    indicatorStyle.value = { opacity: "0" };
    return;
  }
  indicatorStyle.value = {
    width: `${el.offsetWidth}px`,
    translate: `${el.offsetLeft}px 0`,
    opacity: "1",
  };
}

function select(item: PillTabItem<T>) {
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
  // Enable the slide animation only after the initial position is set,
  // so it doesn't slide in from the left on first paint.
  requestAnimationFrame(() => (ready.value = true));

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
    class="relative flex rounded-lg p-1 select-none bg-elevated ring ring-inset ring-accented"
    :class="grow ? 'w-full' : 'w-fit'"
  >
    <!-- sliding pill -->
    <span
      aria-hidden="true"
      class="bg-inverted absolute inset-y-1 left-0 rounded-md shadow-xs"
      :class="ready ? 'transition-[translate,width] duration-200 ease-out' : ''"
      :style="indicatorStyle"
    />

    <button
      v-for="(item, index) in items"
      :key="index"
      type="button"
      data-pill-trigger
      role="tab"
      :aria-selected="index === activeIndex"
      :tabindex="index === activeIndex ? 0 : -1"
      :disabled="item.disabled"
      class="focus-visible:ring-primary/50 relative z-1 inline-flex items-center justify-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-75"
      :class="[
        index === activeIndex ? 'text-inverted' : 'text-muted hover:text-default',
        grow ? 'flex-1' : 'flex-initial',
      ]"
      @click="select(item)"
      @keydown="onKeydown($event, index)"
    >
      {{ item.label }}
    </button>
  </div>
</template>
