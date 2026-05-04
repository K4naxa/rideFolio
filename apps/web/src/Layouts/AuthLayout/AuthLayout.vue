<script setup lang="ts">
import AppSidebar from "@/components/app-sidebar/AppSidebar.vue";
import MobileBottomNav from "./MobileBottomNav/MobileBottomNav.vue";
import { computed, onMounted, onUnmounted, ref, useTemplateRef } from "vue";

const bottomNavEl = useTemplateRef("bottomNav");
const headerEl = useTemplateRef("header");

const headerPx = ref(0);
const bottomNavPx = ref(0);

const headerHeight = computed(() => `${headerPx.value}px`);
const bottomNavHeight = computed(() => `${bottomNavPx.value}px`);

let headerRO: ResizeObserver | null = null;
let bottomRO: ResizeObserver | null = null;

function readBorderBoxHeight(entry: ResizeObserverEntry): number {
  const box = entry.borderBoxSize?.[0];
  if (box) return box.blockSize;
  return (entry.target as HTMLElement).getBoundingClientRect().height;
}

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
</script>
<template>
  <div class="bg-background flex flex-col md:flex-row" id="authLayout">
    <AppSidebar />
    <ResponsiveNotification />

    <div class="bg-background/50 fixed top-0 z-30 w-full backdrop-blur-sm">
      <div ref="header" id="page-header-mobile" />
    </div>

    <main
      class="relative flex min-w-0 flex-1 flex-col pt-[var(--header-height)]"
      :style="{ paddingBottom: bottomNavHeight }"
    >
      <RouterView />
    </main>
    <div
      ref="bottomNav"
      class="bg-background/50 fixed bottom-0 w-full pb-[env(safe-area-inset-bottom)] backdrop-blur-sm"
    >
      <MobileBottomNav />
    </div>
  </div>
</template>

<style>
#authLayout {
  --header-height: v-bind(headerHeight);
  --bottom-nav-height: v-bind(bottomNavHeight);
}
</style>
