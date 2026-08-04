<script setup lang="ts">
import type { Todo } from "@repo/validation";

import { formatDate } from "@/lib/utils/date.ts";
import { useTodoToggle } from "@/features/todos/queries/todo-mutations.ts";
import { useModalStore } from "@/stores/modal.ts";
import TodoResponsiveMenu from "@/features/todos/components/TodoResponsiveMenu.vue";

const props = defineProps<{
  todo: Todo;
  /** Resolved by the list — a row must not run a lookup composable per item. */
  vehicleName?: string;
}>();

const { mutate: toggleTodo } = useTodoToggle();
const modalStore = useModalStore();

// Done work is history: there is nothing to expand inline, so the row goes
// straight to the detail dialog on every breakpoint.
function openDetails() {
  modalStore.onOpen("todoDetails", props.todo.id);
}
</script>

<template>
  <li
    class="group/todo row-divider-inset flex gap-3 items-center py-2.5 px-2 rounded hover:bg-muted transition-colors"
    data-testid="todoItem"
    @click="openDetails"
  >
    <UCheckbox
      @click.stop
      :aria-label="`Mark ${todo.title} as ${todo.isCompleted ? 'incomplete' : 'complete'}`"
      :model-value="todo.isCompleted"
      size="xl"
      @update:modelValue="toggleTodo({ todoId: todo.id, complete: Boolean($event) })"
    />

    <span class="text-sm text-muted line-through min-w-0 truncate">
      {{ todo.title }}
    </span>

    <AppMonoLabel v-if="todo.completedData?.date" class="font-mono ml-auto shrink-0">
      <span v-if="vehicleName" class="mr-2">{{ vehicleName }} </span>
      done {{ formatDate(todo.completedData.date) }}
    </AppMonoLabel>

    <!-- ResponsiveDropdown renders a headless root, so @click.stop must sit on a real element -->
    <div @click.stop><TodoResponsiveMenu :todo="todo" /></div>
  </li>
</template>
