<script lang="ts" setup>
import { onBeforeUnmount, ref } from "vue";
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

/**
 * Clipping is only needed while the height is in motion — a cross-faded view on its
 * way out is absolutely positioned and would otherwise spill past the shrinking box.
 * At rest the box hugs its content exactly, so a permanent `overflow-hidden` would
 * shave off anything painted outside that box: focus outlines, shadows, hover rings.
 */
const isAnimating = ref(false);
let clipTimer: ReturnType<typeof setTimeout> | undefined;

function onResize() {
  const height = measurerRef.value?.offsetHeight;
  if (height === undefined || currentHeight.value === height) return;

  currentHeight.value = height;

  // Skip animation on first mount
  if (!hasInitialized.value) {
    hasInitialized.value = true;
    return;
  }

  isAnimating.value = true;
  clearTimeout(clipTimer);
  clipTimer = setTimeout(() => (isAnimating.value = false), props.duration);
}

useResizeObserver(measurerRef, onResize);

onBeforeUnmount(() => clearTimeout(clipTimer));
</script>

<template>
  <div
    class="transition-height ease-in-out"
    :style="{
      height: currentHeight !== undefined ? `${currentHeight}px` : 'auto',
      transition: hasInitialized ? `height ${props.duration}ms ` : 'none',
    }"
  >
    <div ref="measurerRef" class="relative" :class="isAnimating ? 'overflow-hidden' : ''">
      <slot />
    </div>
  </div>
</template>
