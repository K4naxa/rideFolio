<script setup lang="ts">
import AppSidebar from "@/components/app-sidebar/AppSidebar.vue";
import MobileBottomNav from "./MobileBottomNav/MobileBottomNav.vue";
import { computed, onMounted, onUnmounted, ref, useTemplateRef } from "vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";

const bottomNavEl = useTemplateRef("bottomNav");
const headerEl = useTemplateRef("header");

// Live pixel heights of the fixed header/footer — drive main padding and CSS vars below.
const headerPx = ref(0);
const bottomNavPx = ref(0);

const headerHeight = computed(() => `${headerPx.value}px`);
const bottomNavHeight = computed(() => `${bottomNavPx.value}px`);

let headerRO: ResizeObserver | null = null;
let bottomRO: ResizeObserver | null = null;

// Prefer borderBoxSize (cheap, accurate); fall back to getBoundingClientRect for older browsers.
function readBorderBoxHeight(entry: ResizeObserverEntry): number {
  const box = entry.borderBoxSize?.[0];
  if (box) return box.blockSize;
  return (entry.target as HTMLElement).getBoundingClientRect().height;
}

// Observe the fixed bars so layout reacts to safe-area changes, content swaps, and orientation flips.
onMounted(() => {
  headerRO = new ResizeObserver(([e]) => (headerPx.value = readBorderBoxHeight(e)));
  bottomRO = new ResizeObserver(([e]) => (bottomNavPx.value = readBorderBoxHeight(e)));
  if (headerEl.value) headerRO.observe(headerEl.value);
  if (bottomNavEl.value) bottomRO.observe(bottomNavEl.value);
});

onUnmounted(() => {
  headerRO?.disconnect();
  bottomRO?.disconnect();
});

const isMobile = useIsMobile();
</script>
<template>
  <div class="bg-background flex min-h-svh flex-col md:flex-row" id="authLayout">
    <AppSidebar />
    <ResponsiveNotification />

    <!-- Fixed header — `#page-header-mobile` is a teleport target so child views can inject their own header content. -->
    <div ref="header" class="bg-background/50 fixed top-0 z-30 w-full border-b backdrop-blur-sm">
      <div v-if="isMobile" class="safe-top pb-3">
        <div id="page-header-mobile" />
      </div>
    </div>

    <!--
      Main content sits between the fixed header and bottom nav.
      Subtract the safe-area inset because the header already absorbs it via `safe-top`,
      so the content only needs to clear the visible header surface.
    -->
    <main
      class="relative flex h-fit w-full min-w-0 flex-col"
      :style="{ paddingTop: `calc(${headerHeight} - env(safe-area-inset-top, 0px))`, paddingBottom: bottomNavHeight }"
    >
      <RouterView />
    </main>

    <!-- Fixed bottom nav — pads for the home-indicator safe area on iOS. -->
    <div
      ref="bottomNav"
      class="bg-background/50 fixed bottom-0 w-full pb-[env(safe-area-inset-bottom)] backdrop-blur-sm"
    >
      <MobileBottomNav />
    </div>
  </div>
</template>

<style>
/* Expose measured heights as CSS vars so descendants can offset sticky/scroll regions without prop drilling. */
#authLayout {
  --header-height: v-bind(headerHeight);
  --bottom-nav-height: v-bind(bottomNavHeight);
}
</style>
