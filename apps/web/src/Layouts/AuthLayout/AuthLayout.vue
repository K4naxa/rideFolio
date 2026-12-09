<script setup lang="ts">
import AppSidebar from "@/components/app-sidebar/AppSidebar.vue";
import MobileBottomNav from "./MobileBottomNav/MobileBottomNav.vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { computed } from "vue";
import { useOverlay } from "@/lib/overlay/overlayRoutes.ts";
import { useRoute } from "vue-router";
import { useUpdatePrompt } from "@/lib/relaunch/useUpdatePrompt.ts";
import VehicleDetailsDialog from "@/modals/VehicleDetailsDialog.vue";
import RefillDetailsDialog from "@/features/refill/dialogs/RefillDetailsDialog.vue";
import ServiceRecordDetailsDialog from "@/features/services/dialogs/ServiceRecordDetailsDialog.vue";
import TodoDetailsDialog from "@/features/todos/dialogs/TodoDetailsDialog.vue";

useUpdatePrompt();

const isMobile = useIsMobile();
const { isOverlay, backgroundRoute } = useOverlay();
const route = useRoute();

/*
  Desktop shows an overlay route as a modal over the page it was opened from:
  the main RouterView keeps rendering that page, so Vue reuses its component
  instance and its state survives, and the second RouterView renders the
  overlay. Mobile renders the overlay as the page itself.
*/
const showAsModal = computed(() => isOverlay.value && !isMobile.value && !!backgroundRoute.value);

const showMobileBottomNav = computed(() => isMobile.value && !isOverlay.value && !route.meta.hideMobileBottomNav);
</script>

<template>
  <div class="flex min-h-app flex-col lg:max-h-app lg:flex-row" id="authLayout">
    <AppSidebar />
    <ResponsiveNotification />

    <!-- Each route renders its own header. -->
    <main class="relative scrollbar-thin flex w-full min-w-0 flex-col rounded-xl surface-1 lg:m-4 lg:overflow-y-auto">
      <RouterView :route="showAsModal ? backgroundRoute : undefined" v-slot="{ Component }">
        <div class="flex min-w-0 flex-1 flex-col">
          <component :is="Component" />
        </div>
      </RouterView>

      <RouterView v-if="showAsModal" v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </RouterView>
    </main>

    <div v-if="showMobileBottomNav" class="sticky bottom-0 z-30 mt-auto flex w-full bottom-safe-area">
      <MobileBottomNav />
    </div>

    <!-- Detail dialogs live here, not in App.vue, so guest pages never mount them or their queries. -->
    <VehicleDetailsDialog />
    <RefillDetailsDialog />
    <ServiceRecordDetailsDialog />
    <TodoDetailsDialog />
  </div>
</template>
