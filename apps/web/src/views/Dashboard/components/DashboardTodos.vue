<script setup lang="ts">
import TodoInteractive from "@/components/todos/TodoInteractive.vue";
import Spinner from "@/components/ui/spinner/Spinner.vue";
import FetchError from "@/components/ui/FetchError.vue";
import { useTodosAll } from "@/lib/queries/todos/todo-queries";
import { computed, ref } from "vue";

import LogTypeIcon from "@/components/icons/LogTypeIcon.vue";

const initialRenderTime = ref(Date.now());

const { data: todos, isLoading, isError, isFetching, refetch } = useTodosAll();

// Show uncompleted todos (due first, then by creation), plus recently toggled
const displayedTodos = computed(() => {
  if (!todos.value) return [];
  return todos.value
    .filter(
      (todo) =>
        !todo.isCompleted ||
        (todo?.completedData?.date && new Date(todo.completedData.date).getTime() > initialRenderTime.value),
    )
    .sort((a, b) => {
      // Due todos first
      if (a.dueDate && !b.dueDate) return -1;
      if (!a.dueDate && b?.dueDate) return 1;
      // Among due todos, earliest due first
      if (a?.dueDate && b.dueDate) {
        return new Date(a.dueDate?.date).getTime() - new Date(b.dueDate?.date).getTime();
      }
      // Then by creation order
      return new Date(a.createdData.date).getTime() - new Date(b.createdData.date).getTime();
    });
});

const MAX_ITEMS = 6;
</script>

<template>
  <section class="flex min-h-0 flex-col">
    <header class="mb-1 flex items-center justify-between gap-2">
      <h2 class="mb-1 flex items-center gap-2">
        <LogTypeIcon type="todo" size="default" icon="todo" />
        To-dos
      </h2>
      <div class="flex items-center gap-1">
        <UButton to="/todos" color="neutral" trailing-icon="lucide:chevron-right" size="sm" variant="link">
          View all
        </UButton>
      </div>
    </header>

    <div class="scrollbar-macos max-h-96 overflow-y-auto">
      <div v-if="isLoading" class="grid h-32 place-items-center">
        <Spinner class="text-muted-foreground size-8" />
      </div>
      <FetchError v-else-if="isError" title="Failed to load to-dos" :refetch :isFetching />
      <UEmpty
        title="No Pending to-dos"
        description="Create one to start tracking tasks."
        variant="subtle"
        v-else-if="displayedTodos.length === 0"
      />

      <ul v-else class="flex flex-col gap-2">
        <TodoInteractive v-for="todo in displayedTodos.slice(0, MAX_ITEMS)" :key="todo.id" :todo="todo" show-vehicle />
      </ul>
    </div>
  </section>
</template>
