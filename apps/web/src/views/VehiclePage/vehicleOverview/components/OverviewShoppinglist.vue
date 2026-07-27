<script setup lang="ts">
// used for showing purchased items that have been toggled in this render

// Filtered list to show unpurchased items and recently purchased items (toggled after initial render)
</script>

<template>
  <AppCard class="flex h-64 min-h-0 flex-col overflow-hidden rounded-2xl p-4 gap-3">
    <header class="flex shrink-0 justify-between gap-3 items-baseline">
      <h3>Reminders</h3>
    </header>

    <UEmpty
      class="min-h-0 flex-1"
      title="No pending to-dos"
      description="Create one to start tracking tasks."
    />
  </AppCard>
</template>

<style scoped>
.line-through {
  text-decoration: none;
  position: relative;
}
.line-through::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  height: 1px;
  background-color: currentColor;
  transform: scaleX(0);
  transition: transform 0.1s ease-in-out;
  transform-origin: left;
}
.line-through.purchased::after {
  transform: scaleX(1);
}
</style>
