<script setup lang="ts">
import { useActiveTodos } from "../queries/todo-queries";

import TodoList from "./TodoList.vue";
import { useTodoPreviewPagination } from "../composables/useTodoPreviewPagination.ts";

const props = withDefaults(
  defineProps<{
    showViewAll?: boolean;
    vehicleId?: string;
  }>(),
  {
    showViewAll: false,
    vehicleId: undefined,
  },
);

const { data: todos, isLoading, isError, isFetching, refetch } = useActiveTodos({ vehicleId: () => props.vehicleId });

const { visibleTodos, loadMore, canLoadMore, openTodos } = useTodoPreviewPagination(todos);
</script>

<template>
  <section class="flex flex-col">
    <header class="flex items-center justify-between gap-2">
      <div class="flex min-w-0 items-center gap-2 w-full pb-2">
        <LogTypeIcon type="todo" class="size-8" icon="todo" />
        <h3>To-dos</h3>

        <ULink class="ml-auto text-sm" :to="vehicleId ? { name: 'to-dos', params: { vehicleId } } : { name: 'To-Dos' }">
          {{ openTodos }} open
        </ULink>
      </div>
    </header>
    <AppCard class="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl p-4 gap-3">
      <div v-if="isLoading" class="grid min-h-0 flex-1 place-items-center">
        <Spinner class="text-muted size-8" />
      </div>
      <FetchError v-else-if="isError" class="min-h-0 flex-1" title="Failed to load to-dos" :refetch :isFetching />
      <UEmpty
        v-else-if="todos?.length === 0"
        class="min-h-0 flex-1"
        title="No pending to-dos"
        description="Create one to start tracking tasks."
      />

      <!--
      Half-bleed through the card's `p-4`: `-mr-2` moves the scrollbar out into
      the padding so it clears the dates, `pr-2` puts the rows back where they
      were. A full `-mr-4` would sit the bar under the rounded corner.
    -->
      <TodoList v-else class="-mr-2 pr-2" :todos="visibleTodos" :can-load-more="canLoadMore" @load-more="loadMore" />
    </AppCard>
  </section>
</template>
