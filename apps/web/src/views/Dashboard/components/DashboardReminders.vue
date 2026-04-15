<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import LogTypeIcon from "@/components/icons/LogTypeIcon.vue";
</script>

<template>
  <section class="flex min-h-0 flex-col">
    <header class="mb-1 flex items-center justify-between gap-2">
      <h2 class="mb-1 flex items-center gap-2">
        <LogTypeIcon type="notes" size="default" icon="calendar" />
        Reminders
      </h2>
    </header>

    <Empty class="card">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Icon name="calendar" />
        </EmptyMedia>

        <EmptyTitle>Coming soon</EmptyTitle>
        <EmptyDescription> Service reminders and scheduled maintenance will show up here.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  </section>
</template>
