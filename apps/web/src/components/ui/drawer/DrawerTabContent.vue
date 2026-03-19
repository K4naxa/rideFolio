<script lang="ts" setup>
import { ref, watch, onMounted, onBeforeUnmount, nextTick } from "vue";

export interface DrawerTab {
  id: string;
  label?: string;
}

const props = defineProps<{
  activeTab: string;
  tabs: DrawerTab[];
  /** Transition duration in ms */
  duration?: number;
}>();

const containerRef = ref<HTMLElement | null>(null);
const containerHeight = ref<number | undefined>(undefined);
const isTransitioning = ref(false);

let resizeObserver: ResizeObserver | null = null;

function getActivePane(): HTMLElement | null {
  if (!containerRef.value) return null;
  return containerRef.value.querySelector(`[data-drawer-tab="${props.activeTab}"]`) as HTMLElement | null;
}

function updateHeight() {
  const pane = getActivePane();
  if (!pane) return;
  containerHeight.value = pane.scrollHeight;
}

watch(
  () => props.activeTab,
  async () => {
    isTransitioning.value = true;
    await nextTick();
    updateHeight();

    const duration = props.duration ?? 300;
    setTimeout(() => {
      isTransitioning.value = false;
    }, duration);
  },
);

onMounted(() => {
  resizeObserver = new ResizeObserver(() => {
    updateHeight();
  });

  if (containerRef.value) {
    // Observe all tab panes for size changes
    const panes = containerRef.value.querySelectorAll("[data-drawer-tab]");
    panes.forEach((pane) => resizeObserver!.observe(pane));
  }

  // Set initial height
  nextTick(() => updateHeight());
});

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
});
</script>

<template>
  <div
    ref="containerRef"
    class="relative overflow-hidden"
    :style="{
      height: containerHeight !== undefined ? `${containerHeight}px` : 'auto',
      transition: isTransitioning ? `height ${duration ?? 300}ms cubic-bezier(0.32, 0.72, 0, 1)` : 'none',
    }"
  >
    <div
      v-for="tab in tabs"
      :key="tab.id"
      :data-drawer-tab="tab.id"
      :class="[tab.id === activeTab ? 'relative' : 'invisible absolute inset-x-0 top-0']"
      class="transition-opacity"
    >
      <slot :name="tab.id" />
    </div>
  </div>
</template>
