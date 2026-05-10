<script setup lang="ts">
import Spinner from "@/components/ui/spinner/Spinner.vue";
import FetchError from "@/components/ui/FetchError.vue";
import { useTodosAll } from "@/lib/queries/todos/todo-queries";
import { computed, ref } from "vue";

import LogTypeIcon from "@/components/icons/LogTypeIcon.vue";
import TodoList from "@/components/todos/TodoList.vue";
import { AppIcons } from "@/assets/AppIcons.ts";

const initialRenderTime = ref(Date.now());

const { data: todos, isLoading, isError, isFetching, refetch } = useTodosAll();

const displayedTodos = computed(() => {
  if (!todos.value) return [];
  return todos.value
    .filter(
      (todo) =>
        !todo.isCompleted ||
        (todo?.completedData?.date && new Date(todo.completedData.date).getTime() > initialRenderTime.value),
    )
    .sort((a, b) => {
      if (a.dueDate && !b.dueDate) return -1;
      if (!a.dueDate && b?.dueDate) return 1;
      if (a?.dueDate && b.dueDate) {
        return new Date(a.dueDate?.date).getTime() - new Date(b.dueDate?.date).getTime();
      }
      return new Date(a.createdData.date).getTime() - new Date(b.createdData.date).getTime();
    });
});

const activeCount = computed(() => displayedTodos.value.filter((t) => !t.isCompleted).length);
</script>

<template>
  <section class="flex min-h-0 flex-col overflow-hidden rounded">
    <header class="flex shrink-0 items-center justify-between gap-2 py-2">
      <div class="flex min-w-0 items-center gap-2">
        <LogTypeIcon type="todo" class="size-8" icon="todo" />
        <h3>To-dos</h3>
        <span v-if="activeCount" class="text-muted-foreground text-xs tabular-nums">
          {{ activeCount }}
        </span>
      </div>
      <UButton to="/todos" color="neutral" :trailing-icon="AppIcons.chevronRight" size="xs" variant="link">
        View all
      </UButton>
    </header>

    <div v-if="isLoading" class="grid h-32 place-items-center">
      <Spinner class="text-muted-foreground size-8" />
    </div>
    <FetchError v-else-if="isError" title="Failed to load to-dos" :refetch :isFetching />
    <div v-else-if="displayedTodos.length === 0" class="px-3 py-6">
      <UEmpty title="No pending to-dos" description="Create one to start tracking tasks." />
    </div>

    <TodoList v-else :todos="displayedTodos" class="border-border max-h-80 rounded border" />
  </section>
</template>
