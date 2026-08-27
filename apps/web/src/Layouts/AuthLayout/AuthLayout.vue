<script setup lang="ts">
import AppSidebar from "@/components/app-sidebar/AppSidebar.vue";
import MobileBottomNav from "./MobileBottomNav/MobileBottomNav.vue";
import { computed, onMounted, onUnmounted, ref, useTemplateRef } from "vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";

const bottomNavEl = useTemplateRef("bottomNav");

// Live pixel height of the fixed bottom nav — drives main padding and the CSS var below.
const bottomNavPx = ref(0);

const bottomNavHeight = computed(() => `${bottomNavPx.value}px`);

let bottomRO: ResizeObserver | null = null;

// Prefer borderBoxSize (cheap, accurate); fall back to getBoundingClientRect for older browsers.
function readBorderBoxHeight(entry: ResizeObserverEntry): number {
  const box = entry.borderBoxSize?.[0];
  if (box) return box.blockSize;
  return (entry.target as HTMLElement).getBoundingClientRect().height;
}

// Observe the fixed bar so layout reacts to safe-area changes, content swaps, and orientation flips.
onMounted(() => {
  bottomRO = new ResizeObserver(([e]) => (bottomNavPx.value = readBorderBoxHeight(e)));
  if (bottomNavEl.value) bottomRO.observe(bottomNavEl.value);
});

onUnmounted(() => {
  bottomRO?.disconnect();
});

const isMobile = useIsMobile();
</script>
<template>
  <div class="bg-background flex min-h-svh flex-col md:flex-row" id="authLayout">
    <AppSidebar />
    <ResponsiveNotification />

    <!-- Each route renders its own header; main only has to clear the fixed bottom nav. -->
    <main
      class="relative flex w-full min-w-0 flex-col"
      :style="{ paddingBottom: bottomNavHeight }"
    >
      <RouterView />
    </main>

    <!-- Fixed bottom nav — pads for the home-indicator safe area on iOS. -->
    <div ref="bottomNav" class="fixed bottom-0 z-30 w-full bottom-safe-area flex" v-if="isMobile">
      <MobileBottomNav />
    </div>
  </div>
</template>

<style>
/* Expose the measured height as a CSS var so descendants can offset scroll regions without prop drilling. */
#authLayout {
  --bottom-nav-height: v-bind(bottomNavHeight);
}
</style>
