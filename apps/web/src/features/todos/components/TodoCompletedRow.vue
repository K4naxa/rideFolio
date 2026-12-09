<script setup lang="ts">
import type { Todo } from "@repo/validation";

import { formatDate } from "@/lib/utils/date.ts";
import { useTodoToggle } from "@/features/todos/queries/todo-mutations.ts";
import { useModalStore } from "@/stores/modal.ts";
import TodoResponsiveMenu from "@/features/todos/components/TodoResponsiveMenu.vue";
import { computed } from "vue";
import { cn } from "@/lib/utils.ts";
import { todoColumn, todoRowGrid, type TodoColumn } from "@/features/todos/todoRowGrid.ts";

const props = defineProps<{
  todo: Todo;
  /** Resolved by the list — a row must not run a lookup composable per item. */
  vehicleName?: string;
  /** Reserve the desktop vehicle column, even for a row whose vehicle didn't resolve. */
  showVehicle?: boolean;
}>();

const withVehicle = computed(() => props.showVehicle || props.vehicleName !== undefined);
const col = (column: TodoColumn) => todoColumn(column, withVehicle.value);

const { mutate: toggleTodo } = useTodoToggle();
const modalStore = useModalStore();

// Done work is history: there is nothing to expand inline, so the row goes
// straight to the detail dialog on every breakpoint.
function openDetails() {
  modalStore.onOpen("todoDetails", props.todo.id);
}
</script>

<template>
  <!-- Same anatomy and desktop columns as TodoRow, quieter: done work is history. The done
       date sits in the due-date column. -->
  <li
    :class="
      cn(
        'group/todo row-divider-inset flex cursor-pointer items-center gap-3 py-3 ps-4 pe-2 transition-colors hover:bg-elevated/60 active:bg-elevated',
        todoRowGrid(withVehicle),
      )
    "
    data-testid="todoItem"
    @click="openDetails"
  >
    <UCheckbox
      @click.stop
      :aria-label="`Mark ${todo.title} as ${todo.isCompleted ? 'incomplete' : 'complete'}`"
      :model-value="todo.isCompleted"
      size="xl"
      :ui="{ base: 'rounded-full' }"
      class="lg:col-start-1 lg:row-start-1"
      @update:modelValue="toggleTodo({ todoId: todo.id, complete: Boolean($event) })"
    />

    <div class="flex min-w-0 flex-1 flex-col gap-0.5 lg:contents">
      <span :class="cn('min-w-0 truncate leading-snug text-muted line-through', col('title'))">
        {{ todo.title }}
      </span>
      <span
        v-if="vehicleName || todo.completedData?.date"
        class="flex flex-wrap items-center gap-x-3 text-xs text-dimmed lg:contents lg:text-sm"
      >
        <span v-if="vehicleName" :class="cn('min-w-0 truncate', col('vehicle'))">{{ vehicleName }}</span>
        <span v-if="todo.completedData?.date" :class="col('date')"
          ><span class="lg:hidden">Done </span>{{ formatDate(todo.completedData.date) }}</span
        >
      </span>
    </div>

    <!-- ResponsiveDropdown renders a headless root, so @click.stop must sit on a real element -->
    <div @click.stop :class="cn('flex shrink-0 lg:justify-end', col('actions'))">
      <TodoResponsiveMenu :todo="todo" />
    </div>
  </li>
</template>
