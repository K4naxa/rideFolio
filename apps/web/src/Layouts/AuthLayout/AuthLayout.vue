<script setup lang="ts">
import AppSidebar from "@/components/app-sidebar/AppSidebar.vue";
import MobileBottomNav from "./MobileBottomNav/MobileBottomNav.vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { useRoute } from "vue-router";
import { computed } from "vue";
import {
  useNavigationTransition,
  useStackRoute,
} from "@/lib/composables/useResponsiveFormNavigation.ts";

const isMobile = useIsMobile();
const { transition } = useNavigationTransition();
const { backgroundRoute } = useStackRoute();

const route = useRoute();
/*
  Two-layer mode needs a page to put behind the modal. Without one — a cold load
  or a deep link straight into the form — the main RouterView would fall back to
  the injected route and render the form a second time, so the form renders as a
  page on its own instead.
*/
const showRouteModal = computed<boolean>(
  () => !!route?.meta.isForm && !isMobile.value && !!backgroundRoute.value,
);
</script>

<template>
  <div class="bg-background flex min-h-svh flex-col lg:flex-row" id="authLayout">
    <AppSidebar />
    <ResponsiveNotification />

    <!-- Each route renders its own header. -->
    <main class="relative flex w-full min-w-0 flex-col">
      <!--      Main RouterView element, used to render normal navigation AND background state for desktop route modals-->
      <RouterView :route="showRouteModal ? backgroundRoute : undefined" v-slot="{ Component }">
        <component :is="Component" />
      </RouterView>

      <RouterView v-if="showRouteModal" v-slot="{ Component }">
        <transition name="fade">
          <component :is="Component" />
        </transition>
      </RouterView>
    </main>

    <!--
      Sticky, not fixed: the bar reserves its own space in flow, so the last row of content
      clears it without anything having to measure its height. `bottom-safe-area` absorbs the
      iOS home-indicator inset and re-resolves on rotation by itself. `mt-auto` parks the bar
      at the bottom of the viewport on pages shorter than one screen, where there is no scroll
      for the sticky offset to act on.
    -->
    <div
      v-if="isMobile && !route.meta.isForm"
      class="bottom-safe-area sticky bottom-0 z-30 mt-auto flex w-full"
    >
      <MobileBottomNav />
    </div>
  </div>
</template>
