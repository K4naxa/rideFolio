<script setup lang="ts">
import { useNotifications } from "@/lib/composables/useNotifications.ts";
const { isOpen, hasUnreadNotifications } = useNotifications();
</script>

<template>
  <UChip :show="hasUnreadNotifications">
    <UButton
      variant="ghost"
      color="neutral"
      square
      size="sm"
      @click="isOpen = !isOpen"
      aria-label="Notifications"
      icon="i-lucide-bell"
    >
    </UButton>
  </UChip>
</template>
