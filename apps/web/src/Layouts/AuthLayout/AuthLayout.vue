<script setup lang="ts">
import AppSidebar from "@/components/app-sidebar/AppSidebar.vue";
import MobileBottomNav from "./MobileBottomNav/MobileBottomNav.vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";

const isMobile = useIsMobile();
</script>
<template>
  <div class="bg-background flex min-h-svh flex-col md:flex-row" id="authLayout">
    <AppSidebar />
    <ResponsiveNotification />

    <!-- Each route renders its own header. -->
    <main class="relative flex w-full min-w-0 flex-col">
      <RouterView />
    </main>

    <!--
      Sticky, not fixed: the bar reserves its own space in flow, so the last row of content
      clears it without anything having to measure its height. `bottom-safe-area` absorbs the
      iOS home-indicator inset and re-resolves on rotation by itself. `mt-auto` parks the bar
      at the bottom of the viewport on pages shorter than one screen, where there is no scroll
      for the sticky offset to act on.
    -->
    <div v-if="isMobile" class="bottom-safe-area sticky bottom-0 z-30 mt-auto flex w-full">
      <MobileBottomNav />
    </div>
  </div>
</template>
