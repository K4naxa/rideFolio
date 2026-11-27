<script setup lang="ts">
import type { Todo } from "@repo/validation";

import { computed, ref } from "vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { cn } from "@/lib/utils.ts";
import { useTodoToggle } from "@/features/todos/queries/todo-mutations.ts";
import { useModalStore } from "@/stores/modal.ts";
import TodoResponsiveMenu from "@/features/todos/components/TodoResponsiveMenu.vue";
import { getDueSignals } from "@/features/todos/composables/useTodoDueFormatting.ts";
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

// A row has the width for every deadline the todo carries; the icons tell them apart.
const dueSignals = computed(() => getDueSignals(props.todo));

const isMobile = useIsMobile();
const isExpanded = ref(false);

// There is no room for a disclosure on a phone, so the whole row opens the
// detail dialog instead; on desktop it toggles the description in place.
function handleClick() {
  if (isMobile.value) {
    modalStore.onOpen("todoDetails", props.todo.id);
    return;
  }
  if (props.todo.description) isExpanded.value = !isExpanded.value;
}
</script>

<template>
  <!--
    One row of an inset grouped list (the card is TodoSections'). Title first at reading
    size, then a sentence-case meta line — the old uppercase mono meta was louder than the
    title it described. The checkbox is round, the convention for to-do lists on phones.
  -->
  <li
    class="group/todo row-divider-inset cursor-pointer transition-colors hover:bg-elevated/60 active:bg-elevated"
    :class="cn(isExpanded && 'bg-elevated/60')"
    data-testid="todoItem"
    @click="handleClick"
  >
    <!-- Phones: one flex line, meta under the title. Desktop: columns, see todoRowGrid.ts. -->
    <div :class="cn('flex items-center gap-3 py-3 ps-4 pe-2 lg:items-center', todoRowGrid(withVehicle))">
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
        <span :class="cn('text-highlighted min-w-0 leading-snug wrap-break-word', col('title'))">
          {{ todo.title }}
        </span>
        <span
          v-if="vehicleName || dueSignals.length"
          class="text-muted flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs lg:contents lg:text-sm"
        >
          <span v-if="vehicleName" :class="cn('min-w-0 truncate', col('vehicle'))">{{ vehicleName }}</span>

          <!-- The icon carries the "due" part, so the label is what screen readers get. -->
          <span
            v-for="signal in dueSignals"
            :key="signal.kind"
            :aria-label="signal.label"
            :class="
              cn(
                'mono-data text-muted inline-flex items-center gap-1 font-normal',
                col(signal.kind === 'date' ? 'date' : 'odometer'),
                signal.overdue && 'text-error font-medium',
              )
            "
          >
            <Icon :name="signal.icon" class="size-3.5 shrink-0" />
            {{ signal.text }}
          </span>
        </span>
      </div>

      <div :class="cn('flex shrink-0 items-center lg:justify-end', col('actions'))">
        <UButton
          v-if="todo.description && !isMobile"
          aria-label="Toggle description"
          :aria-expanded="isExpanded"
          @click.stop="handleClick"
          variant="ghost"
          color="neutral"
          size="sm"
          square
          class="text-dimmed"
        >
          <Icon
            name="chevronDown"
            :class="cn('transition duration-200', isExpanded && 'rotate-180')"
          />
        </UButton>

        <!-- ResponsiveDropdown renders a headless root, so @click.stop must sit on a real element -->
        <div @click.stop>
          <TodoResponsiveMenu :todo="todo" />
        </div>
      </div>
    </div>

    <p v-if="isExpanded" class="text-muted ps-12 pe-4 pb-3 -mt-1 text-sm whitespace-pre-line lg:ps-13 lg:max-w-[75ch]">
      {{ todo.description }}
    </p>
  </li>
</template>
