<script setup lang="ts">
import Spinner from "@/components/ui/spinner/Spinner.vue";
import FetchError from "@/components/ui/FetchError.vue";
import { useActiveTodos } from "../queries/todo-queries";

import LogTypeIcon from "@/components/icons/LogTypeIcon.vue";
import TodoList from "./TodoList.vue";
import { AppIcons } from "@/assets/AppIcons.ts";
import { useTodoPreviewPagination } from "@/features/todos/composables/useTodoPreviewPagination.ts";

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

const { visibleTodos, loadMore, canLoadMore } = useTodoPreviewPagination(todos);
</script>

<template>
  <section class="flex min-h-0 flex-col overflow-hidden rounded">
    <header class="flex shrink-0 items-center justify-between gap-2 py-2">
      <div class="flex min-w-0 items-center gap-2">
        <LogTypeIcon type="todo" class="size-8" icon="todo" />
        <h2>To-dos</h2>
      </div>
      <UButton
        v-if="showViewAll"
        to="/todos"
        color="neutral"
        :trailing-icon="AppIcons.chevronRight"
        size="xs"
        variant="ghost"
      >
        View all
      </UButton>
    </header>

    <div v-if="isLoading" class="grid h-32 place-items-center">
      <Spinner class="text-muted-foreground size-8" />
    </div>
    <FetchError v-else-if="isError" title="Failed to load to-dos" :refetch :isFetching />
    <UEmpty
      v-else-if="todos?.length === 0"
      title="No pending to-dos"
      description="Create one to start tracking tasks."
    />

    <TodoList
      v-else
      :todos="visibleTodos"
      :groupKey="props.vehicleId"
      :showVehicleName="!props.vehicleId"
      :canLoadMore
      @loadMore="loadMore"
      class="border-border rounded border lg:max-h-80"
    />
  </section>
</template>
