<script setup lang="ts">
import { RouterView } from "vue-router";
import SettingsModal from "@/modals/Settings/SettingsModal.vue";
import VehicleDetailsDialog from "@/modals/VehicleDetailsDialog.vue";
import RefillDetailsDialog from "@/features/refill/dialogs/RefillDetailsDialog.vue";
import TodoDetailsDialog from "@/features/todos/dialogs/TodoDetailsDialog.vue";
import MyPlanModal from "@/modals/my-plan/MyPlanModal.vue";
import { watch } from "vue";
import { useToast } from "@nuxt/ui/composables";
import { AppIcons } from "@/assets/AppIcons.ts";
import { usePwa } from "@/lib/composables/usePwa.ts";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import ServiceRecordDetailsDialog from "./features/services/dialogs/ServiceRecordDetailsDialog.vue";

const toast = useToast();
const { needRefresh, updateServiceWorker } = usePwa();

watch(needRefresh, (value) => {
  if (value) {
    toast.add({
      title: "New version available!",
      description: "Refresh the page to update.",

      icon: AppIcons.download,
      close: false,
      progress: false,

      color: "primary",
      duration: Infinity,
      orientation: "horizontal",

      actions: [
        {
          label: "Refresh",
          leadingIcon: "i-lucide-refresh-cw",
          onClick: () => updateServiceWorker(),
        },
      ],
    });
  }
});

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
    <SettingsModal />
    <VehicleDetailsDialog />
    <RefillDetailsDialog />
    <ServiceRecordDetailsDialog />
    <TodoDetailsDialog />
    <MyPlanModal />
  </UApp>
</template>
