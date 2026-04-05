<script lang="ts" setup>
import { ref } from "vue";
import { useResizeObserver } from "@vueuse/core";

const props = withDefaults(
  defineProps<{
    /** Transition duration in ms */
    duration?: number;
  }>(),
  { duration: 300 },
);

const measurerRef = ref<HTMLElement | null>(null);
const currentHeight = ref<number | undefined>(undefined);
const hasInitialized = ref(false);

function onResize() {
  const height = measurerRef.value?.offsetHeight;
  if (height === undefined || currentHeight.value === height) return;

  currentHeight.value = height;

  // Skip animation on first mount
  if (!hasInitialized.value) {
    hasInitialized.value = true;
  }
}

useResizeObserver(measurerRef, onResize);
</script>

<template>
  <div
    class="transition-height ease-in-out"
    :style="{
      height: currentHeight !== undefined ? `${currentHeight}px` : 'auto',
      transition: hasInitialized ? `height ${props.duration}ms ` : 'none',
    }"
  >
    <div ref="measurerRef" class="relative overflow-hidden">
      <slot />
    </div>
  </div>
</template>
