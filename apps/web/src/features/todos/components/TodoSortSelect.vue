<script setup lang="ts">
import { AppIcons } from "@/assets/AppIcons.ts";
import { TODO_SORTS, type TodoFilters, type TodoSort } from "@/features/todos/composables/useTodoFilters.ts";

/** The sort picker: inline in the desktop toolbar, inside the sheet on phones. */
defineProps<{ filters: TodoFilters; id?: string }>();
</script>

<template>
  <USelect
    :id="id"
    :model-value="filters.sort"
    :items="[...TODO_SORTS]"
    value-key="value"
    size="lg"
    :leading-icon="AppIcons.sort"
    aria-label="Sort to-dos"
    @update:model-value="(value: TodoSort) => filters.setSort(value)"
  />
</template>
