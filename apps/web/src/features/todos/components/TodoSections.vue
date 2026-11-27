<script setup lang="ts">
import { computed, ref } from "vue";
import { Spinner } from "@/components/ui/spinner";
import { useActiveTodos, useCompletedTodos } from "@/features/todos/queries/todo-queries.ts";
import { useTodoSearch } from "@/features/todos/composables/useTodoSearch.ts";
import type { TodoFilters } from "@/features/todos/composables/useTodoFilters.ts";
import { useRouter } from "vue-router";
import TodoTable from "@/features/todos/components/TodoTable.vue";
import TodosEmptyState from "@/features/todos/components/TodosEmptyState.vue";

/**
 * The body of a todo page: open list, completed list, and every state in
 * between. It owns its own queries so the pages around it only have to say
 * *which* todos they are about — the vehicle page and the all-vehicles page
 * differ in their toolbar, not in this.
 */
const props = defineProps<{
  /** Live value of the page's search box. */
  searchQuery: string;
  /** Scope to one vehicle; omit for every vehicle. */
  vehicleId?: string;
  /** Name each row's vehicle — worth it only when the list spans several. */
  showVehicle?: boolean;
  /** Due filters and sort, owned by the page so the rail and the drawer share them. */
  filters?: TodoFilters;
}>();

const router = useRouter();
function createTodo() {
  void router.push({ name: "TodoNew" });
}

const {
  data: activeTodos,
  isLoading: activeIsLoading,
  isError: activeIsError,
  refetch: activeRefetch,
} = useActiveTodos({ vehicleId: () => props.vehicleId });

// Collapsed shows the last 3 months; expanded pulls the full history. Both are separate
// cache entries, so toggling back to the preview never re-fetches.
const showAllCompleted = ref(false);
const {
  data: completedTodos,
  total: completedTotal,
  isError: completedIsError,
  refetch: completedRefetch,
  isFetching: isFetchingCompleted,
} = useCompletedTodos({
  vehicleId: () => props.vehicleId,
  range: () => (showAllCompleted.value ? "all" : "recent"),
});

const { filter } = useTodoSearch(() => props.searchQuery);
const filteredActiveTodos = filter(activeTodos);
const filteredCompletedTodos = filter(completedTodos);

// The due filters describe open work, so they narrow the open list only — the completed
// section hides itself while any is on rather than pretending it was filtered too. The
// sort is meaningful for both, so it applies to both.
const visibleActiveTodos = computed(() =>
  props.filters ? props.filters.apply(filteredActiveTodos.value) : filteredActiveTodos.value,
);
const visibleCompletedTodos = computed(() =>
  props.filters ? props.filters.order(filteredCompletedTodos.value) : filteredCompletedTodos.value,
);

/** Filters excluded everything, but there is open work behind them. */
const filteredToNothing = computed(
  () => Boolean(props.filters?.isFiltered) && visibleActiveTodos.value.length === 0,
);
</script>

<template>
  <div class="relative">
    <!-- ── Open todos ────────────────────────────────────────────── -->
    <section>
      <div v-if="activeIsLoading" class="flex flex-col">
        <Spinner class="mx-auto my-10" />
      </div>

      <FetchError
        v-else-if="activeIsError"
        :refetch="activeRefetch"
        title="Unable to load open todos"
      />

      <TodosEmptyState
        v-else-if="completedTotal === 0 && activeTodos?.length === 0"
        variant="none"
        @create="createTodo"
      />

      <TodosEmptyState
        v-else-if="completedTotal > 0 && activeTodos?.length === 0"
        variant="allDone"
        :completed-total="completedTotal"
        @create="createTodo"
      />

      <TodosEmptyState
        v-else-if="
          searchQuery && filteredActiveTodos.length === 0 && filteredCompletedTodos.length === 0
        "
        variant="noMatch"
        :search-query="searchQuery"
      />

      <TodosEmptyState
        v-else-if="filteredToNothing"
        variant="noFilterMatch"
        @clear-filters="filters?.clear()"
      />

      <!-- Each list is an inset grouped card, the shape a phone's settings and reminders use. -->
      <div v-else class="flex flex-col gap-3">
        <AppSectionHeader title="Open" :count="visibleActiveTodos?.length ?? '-'" />
        <AppCard padding="none" class="overflow-hidden">
          <TodoTable :todos="visibleActiveTodos" variant="open" :show-vehicle="showVehicle" />
        </AppCard>
      </div>
    </section>

    <!-- ── Completed todos ───────────────────────────────────────── -->
    <!-- No loader: the section stays invisible until there is something to show. -->
    <section
      v-if="
        !filters?.isFiltered &&
        ((searchQuery && filteredCompletedTodos.length > 0) ||
          completedTotal > 0 ||
          completedIsError)
      "
      class="mt-8"
    >
      <FetchError
        v-if="completedIsError"
        :refetch="completedRefetch"
        title="Unable to load completed."
      />

      <div v-else class="flex flex-col gap-3">
        <AppSectionHeader title="Completed" :count="showAllCompleted ? 'All' : 'Last 3 months'">
          <template #actions>
            <UButton
              variant="ghost"
              color="neutral"
              size="sm"
              :loading="isFetchingCompleted"
              class="text-muted"
              @click="showAllCompleted = !showAllCompleted"
            >
              {{ showAllCompleted ? "Show less" : `Show all ${completedTotal}` }}
            </UButton>
          </template>
        </AppSectionHeader>

        <p
          v-if="!searchQuery && filteredCompletedTodos.length === 0"
          class="text-dimmed rounded-lg border border-dashed border-default px-4 py-3 text-sm"
        >
          Nothing completed in the last 3 months.
        </p>

        <AppCard v-else padding="none" class="overflow-hidden">
          <TodoTable :todos="visibleCompletedTodos" variant="completed" :show-vehicle="showVehicle" />
        </AppCard>
      </div>
    </section>
  </div>
</template>
