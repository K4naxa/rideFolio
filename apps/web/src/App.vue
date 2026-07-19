<script setup lang="ts">
import { RouterView } from "vue-router";
import VehicleFormModal from "./modals/VehicleFormModal.vue";
import RefillModal from "./features/refill/dialogs/RefillModal.vue";
import NoteModal from "./modals/NoteModal.vue";
import TodoModal from "./features/todos/dialogs/TodoModal.vue";
import GroupModal from "./modals/GroupModal.vue";
import QuickLinkModal from "@/modals/QuickLinkModal.vue";
import CreateMaintenanceModal from "@/modals/Maintenance/createMaintenanceModal.vue";
import SettingsModal from "@/modals/Settings/SettingsModal.vue";
import ShoppingItemModal from "@/modals/ShoppingItemModal.vue";
import VehicleDetailsDialog from "@/modals/VehicleDetailsDialog.vue";
import RefillDetailsDialog from "@/features/refill/dialogs/RefillDetailsDialog.vue";
import MaintenanceDetailsDialog from "@/modals/MaintenanceDetailsDialog.vue";
import TodoDetailsDialog from "@/features/todos/dialogs/TodoDetailsDialog.vue";
import FeedbackModal from "@/modals/FeedbackModal.vue";
import MyPlanModal from "@/modals/my-plan/MyPlanModal.vue";
import { watch } from "vue";
import { useToast } from "@nuxt/ui/composables";
import { AppIcons } from "@/assets/AppIcons.ts";
import { usePwa } from "@/lib/composables/usePwa.ts";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";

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
  <UApp :toaster="{ position: isMobile ? 'top-center' : 'bottom-right' }">
    <RouterView />

    <!-- Modals -->
    <VehicleFormModal />
    <RefillModal />
    <TodoModal />
    <NoteModal />
    <CreateMaintenanceModal />
    <GroupModal />
    <QuickLinkModal />
    <SettingsModal />
    <ShoppingItemModal />
    <VehicleDetailsDialog />
    <RefillDetailsDialog />
    <MaintenanceDetailsDialog />
    <TodoDetailsDialog />
    <FeedbackModal />
    <MyPlanModal />
  </UApp>
</template>
