<script setup lang="ts">
import { queryKeys } from "@/lib/queries/queryKeys.ts";

import NotificationsList from "@/components/notifications/NotificationsList.vue";
import { useNotifications } from "@/lib/composables/useNotifications.ts";
import { useQueryClient } from "@tanstack/vue-query";
import { AppIcons } from "@/assets/AppIcons.ts";

const queryClient = useQueryClient();
const { isOpen } = useNotifications();
// Desktop panel slides in right after the sidebar; tracks sidebar collapse state

function close() {
  isOpen.value = false;
  queryClient.invalidateQueries({ queryKey: queryKeys.notification.all });
}
</script>

<template>
  <USlideover title="Notifications" close side="left" v-model:open="isOpen" :ui="{ body: 'p-0 sm:p-0' }">
    <!-- Notification list -->
    <template #header>
      <div class="flex w-full items-center justify-between">
        <h2 class="text-lg font-semibold">Notifications</h2>
        <UButton
          color="neutral"
          variant="ghost"
          @click="close"
          class="ml-auto"
          aria-label="Close"
          :icon="AppIcons.close"
        />
      </div>
    </template>
    <template #body>
      <NotificationsList />
    </template>
  </USlideover>
</template>
