<script setup lang="ts">
/**
 * The `#chips` row: scrolls sideways edge to edge on phones (bleeding into the
 * container padding so a chip can scroll off the screen edge rather than off a
 * gutter), wraps on desktop.
 */
defineProps<{ label: string }>();
</script>

<template>
  <div
    role="group"
    :aria-label="label"
    class="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0"
  >
    <slot />
  </div>
</template>
