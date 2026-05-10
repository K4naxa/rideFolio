<script setup lang="ts">
import LogTypeIcon from "@/components/icons/LogTypeIcon.vue";
import { AppIcons } from "@/assets/AppIcons.ts";
</script>

<template>
  <section class="flex min-h-0 flex-col">
    <header class="mb-1 flex items-center justify-between gap-2">
      <h2 class="mb-1 flex items-center gap-2">
        <LogTypeIcon type="notes" size="default" icon="calendar" />
        Reminders
      </h2>
    </header>

    <UEmpty
      variant="outline"
      :icon="AppIcons.calendar"
      title="Coming soon"
      description="Service reminders and scheduled maintenance will show up here."
      class="[&_svg]:size-5"
    />
  </section>
</template>
