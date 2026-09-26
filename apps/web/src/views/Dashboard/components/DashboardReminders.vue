<script setup lang="ts"></script>

<template>
  <section class="flex flex-col flex-1">
    <header class="flex shrink-0 items-center gap-2 pb-2">
      <LogTypeIcon type="note" class="size-8" icon="bell" />
      <h3>Reminders</h3>
    </header>
    <AppCard class="flex flex-1 min-h-0 flex-col overflow-hidden rounded-2xl p-4 gap-3">
      <UEmpty variant="naked" title="Coming soon" description="Service reminders will show up here." class="m-auto" />
    </AppCard>
  </section>
</template>
