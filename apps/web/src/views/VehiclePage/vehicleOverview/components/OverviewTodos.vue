<script setup lang="ts">
import Spinner from "@/components/ui/spinner/Spinner.vue";
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle";
import { useVehicleTodos } from "@/lib/queries/todos/todo-queries";
import { useModalStore } from "@/stores/modal";
import { computed, ref } from "vue";

import FetchError from "@/components/ui/FetchError.vue";
import LogTypeIcon from "@/components/icons/LogTypeIcon.vue";
import { AppIcons } from "@/assets/AppIcons.ts";

const { currentVehicleId } = useCurrentVehicle();
const modalStore = useModalStore();

// used for showing completed todos that have been toggled in this render
const initialRenderTime = ref(Date.now());

const {
  data: todos,
  isLoading: isTodosLoading,
  isError: isTodosError,
  isFetching,
  refetch,
} = useVehicleTodos(currentVehicleId);

// Filter the list to show uncompleted todos and recently completed todos (toggled after initial render)
const displayedTodos = computed(
  () =>
    todos.value?.filter(
      (todo) =>
        !todo.isCompleted ||
        (todo?.completedData?.date && new Date(todo.completedData.date).getTime() > initialRenderTime.value),
    ) || [],
);
</script>
<template>
  <div class="flex h-full max-h-96 min-h-0 min-w-0 flex-col">
    <div class="mb-1 flex items-center justify-between gap-2">
      <h2 class="mb-1 flex items-center gap-2">
        <LogTypeIcon type="todo" size="default" icon="todo" />
        To-dos
      </h2>

      <UButton
        @click="modalStore.onOpen('createTodo')"
        color="neutral"
        variant="ghost"
        size="sm"
        class="shrink-0"
        :icon="AppIcons.plus"
      />
    </div>

    <div v-if="isTodosLoading" class="grid flex-1 place-items-center">
      <Spinner class="text-muted-foreground size-10" />
    </div>

    <FetchError v-else-if="isTodosError" title="Failed to load to-dos" :refetch :isFetching />

    <UEmpty
      v-else-if="displayedTodos.length === 0"
      title="No Pending to-dos"
      description="Create one to start tracking tasks."
    />

    <div v-else class="scrollbar-macos flex overflow-y-auto py-2 lg:h-full">
      <ul class="w-full space-y-2">
        <TransitionGroup name="list">
          <TodoItem v-for="todo in displayedTodos" :key="todo.id" :todo="todo" />
        </TransitionGroup>
      </ul>
    </div>
  </div>
</template>
