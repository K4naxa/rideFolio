<script setup lang="ts">
import { RouterView } from "vue-router";
import VehicleDetailsDialog from "@/modals/VehicleDetailsDialog.vue";
import RefillDetailsDialog from "@/features/refill/dialogs/RefillDetailsDialog.vue";
import TodoDetailsDialog from "@/features/todos/dialogs/TodoDetailsDialog.vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import ServiceRecordDetailsDialog from "./features/services/dialogs/ServiceRecordDetailsDialog.vue";

const isMobile = useIsMobile();
</script>

<template>
  <!--  Nuxt Wrapper -->
  <!-- ignoreNonKeyboardFocus: dialogs auto-focus their first focusable element on
       open (e.g. a modal's close/delete button). UTooltip opens on any `focus`
       event by default, so that programmatic focus was popping tooltips open
       immediately instead of on hover/keyboard-tab. This restricts opening to
       real `:focus-visible` keyboard focus. -->
  <UApp :toaster="{ position: isMobile ? 'top-center' : 'bottom-right' }" :tooltip="{ ignoreNonKeyboardFocus: true }">
    <RouterView />

    <!-- Modals -->
    <VehicleDetailsDialog />
    <RefillDetailsDialog />
    <ServiceRecordDetailsDialog />
    <TodoDetailsDialog />
  </UApp>
</template>
