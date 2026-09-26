<script setup lang="ts">
import { useNotifications } from "@/lib/composables/useNotifications.ts";
import { AppIcons } from "@/assets/AppIcons.ts";

const { isOpen, hasUnreadNotifications } = useNotifications();
</script>

<template>
  <UChip :show="hasUnreadNotifications" inset>
    <UButton
      variant="ghost"
      color="neutral"
      square
      size="sm"
      @click="isOpen = !isOpen"
      aria-label="Notifications"
      :icon="AppIcons.bell"
    >
    </UButton>
  </UChip>
</template>
