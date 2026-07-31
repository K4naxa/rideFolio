<script setup lang="ts">
import {
  TODO_DUE_FILTERS,
  TODO_SORTS,
  type TodoFilters,
  type TodoSort,
} from "@/features/todos/composables/useTodoFilters.ts";

/**
 * The due-bucket chips and the sort picker. Rendered twice — once in the desktop rail,
 * once in the mobile filter drawer — against the same `filters` instance, so this exists
 * to keep the two from drifting apart.
 */
defineProps<{ filters: TodoFilters }>();
</script>

<template>
  <div class="space-y-3">
    <div class="flex flex-wrap gap-2">
      <UButton
        v-for="option in TODO_DUE_FILTERS"
        :key="option.value"
        :label="option.label"
        :active="filters.isActive(option.value)"
        :aria-pressed="filters.isActive(option.value)"
        variant="soft"
        color="primary"
        activeColor="primary"
        activeVariant="solid"
        class="mono-label uppercase text-2xs"
        @click="filters.toggleDue(option.value)"
      />
    </div>

    <div class="space-y-1.5">
      <AppMonoLabel as="label" for="todo-sort">Sort by</AppMonoLabel>
      <USelect
        id="todo-sort"
        :model-value="filters.sort"
        :items="[...TODO_SORTS]"
        value-key="value"
        class="w-full"
        size="lg"
        @update:model-value="(value: TodoSort) => filters.setSort(value)"
      />
    </div>
  </div>
</template>
