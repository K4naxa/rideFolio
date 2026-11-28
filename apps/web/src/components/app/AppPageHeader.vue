<script setup lang="ts">
/**
 * AppPageHeader — the title block of a top-level list page (Timeline, To-dos,
 * Notes, and Files / Statistics when they arrive).
 *
 * THE RULE
 *  - An `h1` and an optional one-line description, at every width. No layout
 *    renders a title on phones, so a page that hides its own leaves the user
 *    with none.
 *  - No actions here. The primary action belongs to the AppToolbar directly
 *    below, so it sits in the same spot on every page, including the vehicle
 *    tabs, which have the vehicle hero for a header instead of this.
 */
defineProps<{ title: string; description?: string }>();
</script>

<template>
  <header class="flex flex-col gap-1">
    <h1 class="leading-tight">{{ title }}</h1>
    <p v-if="description" class="text-muted">{{ description }}</p>
  </header>
</template>
