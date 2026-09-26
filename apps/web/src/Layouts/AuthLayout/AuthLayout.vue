<script setup lang="ts">
import AppSidebar from "@/components/app-sidebar/AppSidebar.vue";
import MobileBottomNav from "./MobileBottomNav/MobileBottomNav.vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { useRoute } from "vue-router";
import { computed } from "vue";
import { useNavigationTransition, useStackRoute } from "@/lib/composables/useResponsiveFormNavigation.ts";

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
const showRouteModal = computed<boolean>(() => !!route?.meta.isForm && !isMobile.value && !!backgroundRoute.value);

/*
  A leaving pane is taken out of flow (`position: fixed`, see main.css) so the
  arriving one owns the document height on its own. Fixed anchors it to the top
  of the viewport, though, which would show the page the user is leaving from
  its own top rather than from wherever they had scrolled to — and vue-router
  resets the scroll on the way in regardless. Pulling the pane up by the offset
  it is losing leaves it under the eye, exactly where it was when it was tapped.
*/
function pinLeavingPane(el: Element) {
  const offset = window.scrollY;
  const pane = el as HTMLElement;
  pane.style.marginTop = `-${offset}px`;
  pane.style.height = `calc(var(--app-height) + ${offset}px)`;
}
</script>

<template>
  <div class="flex min-h-app flex-col lg:flex-row lg:max-h-app" id="authLayout">
    <AppSidebar />
    <ResponsiveNotification />

    <!-- Each route renders its own header. -->
    <main class="relative flex w-full min-w-0 flex-col rounded-xl surface-1 lg:overflow-y-auto scrollbar-thin lg:m-4">
      <RouterView :route="showRouteModal ? backgroundRoute : undefined" v-slot="{ Component, route: paneRoute }">
        <Transition :name="isMobile ? transition : 'nav-none'" @before-leave="pinLeavingPane">
          <div class="nav-pane" :key="paneRoute.meta.isForm ? 'form' : 'page'">
            <component :is="Component" />
          </div>
        </Transition>
      </RouterView>

      <RouterView v-if="showRouteModal" v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </RouterView>
    </main>

    <div v-if="isMobile && !route.meta.isForm" class="bottom-safe-area sticky bottom-0 z-30 mt-auto flex w-full">
      <MobileBottomNav />
    </div>
  </div>
</template>
