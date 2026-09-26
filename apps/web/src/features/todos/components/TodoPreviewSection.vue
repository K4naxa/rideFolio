<script setup lang="ts">
import { computed } from "vue";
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

const todosRoute = computed(() =>
  props.vehicleId ? { name: "to-dos", params: { vehicleId: props.vehicleId } } : { name: "To-Dos" },
);
</script>

<template>
  <section class="flex min-w-0 flex-col h-full">
    <header class="flex items-center justify-between gap-2">
      <div class="flex min-w-0 items-center gap-2 w-full pb-2">
        <LogTypeIcon type="todo" class="size-8" icon="todo" />
        <!-- Count is mono because it is data about the section, not part of its name. -->
        <h3 class="flex items-baseline gap-2">
          To-dos
          <span class="text-dimmed text-xs" v-if="openTodos">{{ openTodos }}</span>
        </h3>

        <!-- The one way out to the full list — on mobile it is also where the rows past the cap live. -->
        <ULink
          class="text-muted hover:text-primary ml-auto inline-flex items-center gap-1 text-sm transition-colors"
          :to="todosRoute"
        >
          View all
          <Icon name="arrowRight" class="size-3.5" />
        </ULink>
      </div>
    </header>
    <!-- Desktop caps the height and the list scrolls inside; mobile is capped by count instead
         (see useTodoPreviewPagination), so it never gets tall enough to need the cap. -->
    <AppCard class="flex flex-1 flex-col overflow-hidden rounded-2xl p-0 gap-3 lg:min-h-60 lg:max-h-80">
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
      <TodoList v-else class="" :todos="visibleTodos" :can-load-more="canLoadMore" @load-more="loadMore" />
    </AppCard>
  </section>
</template>
