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

const {
  data: todos,
  isLoading,
  isError,
  isFetching,
  refetch,
} = useActiveTodos({ vehicleId: () => props.vehicleId });

const { visibleTodos, loadMore, canLoadMore, openTodos } = useTodoPreviewPagination(todos);
</script>

<template>
  <AppCard class="flex h-64 min-h-0 flex-col overflow-hidden rounded-2xl p-4 gap-3">
    <header class="flex shrink-0 justify-between gap-3 items-baseline">
      <h3>Todos</h3>
      <RouterLink :to="vehicleId ? { name: 'to-dos', params: { vehicleId } } : { name: 'To-Dos' }">
        <SectionHeader class="hover:text-primary">{{ openTodos }} open</SectionHeader>
      </RouterLink>
    </header>
    <!--    <header class="flex shrink-0 items-center justify-between gap-2 py-2">-->
    <!--      <div class="flex min-w-0 items-center gap-2">-->
    <!--        <LogTypeIcon type="todo" class="size-8" icon="todo" />-->
    <!--        <h2>To-dos</h2>-->
    <!--      </div>-->
    <!--      <UButton-->
    <!--        v-if="showViewAll"-->
    <!--        to="/todos"-->
    <!--        color="neutral"-->
    <!--        :trailing-icon="AppIcons.chevronRight"-->
    <!--        size="xs"-->
    <!--        variant="ghost"-->
    <!--      >-->
    <!--        View all-->
    <!--      </UButton>-->
    <!--    </header>-->

    <div v-if="isLoading" class="grid min-h-0 flex-1 place-items-center">
      <Spinner class="text-muted-foreground size-8" />
    </div>
    <FetchError
      v-else-if="isError"
      class="min-h-0 flex-1"
      title="Failed to load to-dos"
      :refetch
      :isFetching
    />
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
    <TodoList
      v-else
      class="-mr-2 pr-2"
      :todos="visibleTodos"
      :can-load-more="canLoadMore"
      @load-more="loadMore"
    />
  </AppCard>
</template>
