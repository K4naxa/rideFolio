<script setup lang="ts"></script>

<template>
  <AppCard class="flex h-64 min-h-0 flex-col overflow-hidden rounded-2xl p-4 gap-3">
    <header class="flex shrink-0 justify-between gap-3 items-baseline">
      <h3>Reminders</h3>
    </header>

    <UEmpty
      variant="naked"
      title="Coming soon"
      description="Service reminders and scheduled maintenance will show up here."
      class="m-auto"
    />
  </AppCard>
</template>
