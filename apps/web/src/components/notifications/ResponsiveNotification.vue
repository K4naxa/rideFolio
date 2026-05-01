<script setup lang="ts">
import { onMounted, onUnmounted, useTemplateRef, watch } from "vue";
import { useQueryClient } from "@tanstack/vue-query";
import { queryKeys } from "@/lib/queries/queryKeys.ts";

import NotificationsList from "@/components/notifications/NotificationsList.vue";
import { onClickOutside } from "@vueuse/core";
import { useNotifications } from "@/lib/composables/useNotifications.ts";

const queryClient = useQueryClient();

const { isOpen } = useNotifications();
// Desktop panel slides in right after the sidebar; tracks sidebar collapse state
const desktopNotificationPanel = useTemplateRef("DesktopNotificationPanel");

function close() {
  isOpen.value = false;
  queryClient.invalidateQueries({ queryKey: queryKeys.notification.all });
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === "Escape" && isOpen.value) close();
}

onClickOutside(
  desktopNotificationPanel,
  () => {
    if (isOpen.value) close();
  },
  { ignore: ["[data-radix-popper-content-wrapper]", "[role=dialog]", "[data-vaul-drawer]"] },
);

onMounted(() => window.addEventListener("keydown", handleKeydown));
onUnmounted(() => window.removeEventListener("keydown", handleKeydown));

watch(isOpen, (isOpen) => {
  console.log("isOpen", isOpen);
});
</script>

<template>
  <USlideover title="Notifications" side="left" v-model:open="isOpen">
    <!-- Notification list -->
    <template #body>
      <NotificationsList />
    </template>
  </USlideover>
</template>

<style scoped>
.notification-panel-enter-active {
  transition:
    transform 0.3s ease,
    opacity 0.3s ease;
}
.notification-panel-leave-active {
  transition:
    transform 0.2s ease,
    opacity 0.2s ease;
}
.notification-panel-from {
  transform: translateX(-100%);
  opacity: 0;
}
</style>
