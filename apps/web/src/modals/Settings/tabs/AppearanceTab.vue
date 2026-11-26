<script setup lang="ts">
import SectionHeader from "@/components/ui/SectionHeader.vue";
import ThemeSelectionGroup from "@/modals/Settings/components/ThemeSelectionGroup.vue";
</script>

<template>
  <div class="flex flex-col gap-6">
    <SectionHeader>Theme</SectionHeader>

    <!-- Theme lives in localStorage (stores/theme.ts), unlike the account-level units. -->
    <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <span class="text-muted text-sm">Applies to this device only</span>
      <ThemeSelectionGroup variant="big" class="sm:w-64" />
    </div>
  </div>
</template>
