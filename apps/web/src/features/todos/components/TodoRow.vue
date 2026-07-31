<script setup lang="ts">
import type { Todo } from "@repo/validation";

import { computed, ref } from "vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { cn } from "@/lib/utils.ts";
import { useTodoToggle } from "@/features/todos/queries/todo-mutations.ts";
import { useModalStore } from "@/stores/modal.ts";
import TodoResponsiveMenu from "@/features/todos/components/TodoResponsiveMenu.vue";
import { getDueSignals } from "@/features/todos/composables/useTodoDueFormatting.ts";

const props = defineProps<{
  todo: Todo;
  /** Resolved by the list — a row must not run a lookup composable per item. */
  vehicleName?: string;
}>();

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
  <li
    class="group/todo row-divider-inset py-3.5 px-2 rounded hover:bg-muted transition-colors"
    :class="cn(isExpanded && 'bg-muted')"
    data-testid="todoItem"
    @click="handleClick"
  >
    <div class="flex gap-4 items-center">
      <UCheckbox
        @click.stop
        :aria-label="`Mark ${todo.title} as ${todo.isCompleted ? 'incomplete' : 'complete'}`"
        :model-value="todo.isCompleted"
        size="xl"
        @update:modelValue="toggleTodo({ todoId: todo.id, complete: Boolean($event) })"
      />

      <div class="flex flex-col gap-1 items-start min-w-0 flex-1">
        <span class="text-sm wrap-break-word">
          {{ todo.title }}
        </span>
        <span class="mono-label flex flex-wrap items-center gap-x-2 gap-y-1">
          <span v-if="vehicleName">{{ vehicleName }}</span>

          <!-- The icon carries the "due" part, so the label is what screen readers get. -->
          <span
            v-for="signal in dueSignals"
            :key="signal.kind"
            :aria-label="signal.label"
            :class="cn('inline-flex items-center gap-1', signal.overdue && 'text-error')"
          >
            <Icon :name="signal.icon" class="size-3 shrink-0" />
            {{ signal.text }}
          </span>
        </span>
      </div>

      <div class="ml-auto flex shrink-0 items-center gap-1">
        <div class="flex size-8 items-center justify-center">
          <UButton
            v-if="todo.description && !isMobile"
            aria-label="Toggle description"
            :aria-expanded="isExpanded"
            @click.stop="handleClick"
            variant="ghost"
            color="neutral"
            square
          >
            <Icon
              name="chevronDown"
              :class="cn('transition duration-200', isExpanded && 'rotate-180')"
            />
          </UButton>
        </div>

        <!-- ResponsiveDropdown renders a headless root, so @click.stop must sit on a real element -->
        <div @click.stop>
          <TodoResponsiveMenu :todo="todo" />
        </div>
      </div>
    </div>

    <p v-if="isExpanded" class="ml-9 mt-2 text-sm text-muted-foreground">
      {{ todo.description }}
    </p>
  </li>
</template>
