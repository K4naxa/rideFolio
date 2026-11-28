<script setup lang="ts">
import { computed } from "vue";
import AppToolbar from "@/components/app/toolbar/AppToolbar.vue";
import AppToolbarFilter from "@/components/app/toolbar/AppToolbarFilter.vue";
import AppFilterOptionList from "@/components/app/toolbar/AppFilterOptionList.vue";
import type { FilterOption } from "@/components/app/toolbar/toolbarSurface.ts";
import TodoDueSummary from "@/features/todos/components/TodoDueSummary.vue";
import { TODO_SORTS, type TodoFilters } from "@/features/todos/composables/useTodoFilters.ts";

/**
 * Everything above a to-do list, shared by the vehicle page and the all-vehicles page:
 * the AppToolbar row (search · page filters · sort · New to-do) with the due chips under it.
 *
 * The `filters` slot is the page's own filter (the all-vehicles page's vehicle filter),
 * as AppToolbarFilters; it lands beside the sort on desktop and in the sheet on phones.
 */
const props = defineProps<{
  filters: TodoFilters;
  /** Scope the summary counts to one vehicle; omit for every vehicle. */
  vehicleId?: string;
  /** How many page-level filters in the slot are set. */
  extraActiveCount?: number;
}>();

const search = defineModel<string>("search", { required: true });
const emit = defineEmits<{ clear: [] }>();

const sortOptions = computed<FilterOption[]>(() =>
  TODO_SORTS.map((sort) => ({
    id: sort.value,
    label: sort.label,
    isActive: props.filters.sort === sort.value,
    onSelect: () => props.filters.setSort(sort.value),
  })),
);
const sortSummary = computed(() => TODO_SORTS.find((s) => s.value === props.filters.sort)?.label ?? "");
const sortChanged = computed(() => props.filters.sort !== "due");

// A non-default sort counts: it changes the list just as much as a filter does.
const activeCount = computed(
  () => props.filters.activeCount + (sortChanged.value ? 1 : 0) + (props.extraActiveCount ?? 0),
);

function reset() {
  props.filters.clear();
  emit("clear");
}
</script>

<template>
  <AppToolbar
    v-model:search="search"
    search-label="Search to-dos"
    search-placeholder="Search to-dos"
    :active-count="activeCount"
    :action="{ label: 'New to-do', to: { name: 'TodoNew' } }"
    @reset="reset"
  >
    <template #filters>
      <slot name="filters" />

      <AppToolbarFilter
        label="Sort"
        icon="sort"
        :summary="sortSummary"
        :active="sortChanged"
        panel-class="w-56 py-1 [--row-px:0.75rem]"
      >
        <template #default="{ close }">
          <AppFilterOptionList :options="sortOptions" @select="close()" />
        </template>
      </AppToolbarFilter>
    </template>

    <template #chips>
      <TodoDueSummary :filters="props.filters" :vehicle-id="props.vehicleId" />
    </template>
  </AppToolbar>
</template>
