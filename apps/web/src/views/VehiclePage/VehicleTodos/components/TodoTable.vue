<script setup lang="ts">
import type { Todo } from "@repo/validation";

import { computed, ref } from "vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { cn, formatDate } from "@/lib/utils.ts";
import { useTodoToggle } from "@/features/todos/queries/todo-mutations.ts";
import { useModalStore } from "@/stores/modal.ts";
import TodoResponsiveMenu from "@/features/todos/components/TodoResponsiveMenu.vue";
import { getPrimaryDue } from "@/features/todos/composables/useTodoDueFormatting.ts";

interface TodoTableProps {
  todos: Todo[];
  variant: "normal" | "minimal";
}
const props = defineProps<TodoTableProps>();

// A row shows one due signal, not both — see getPrimaryDue.
const rows = computed(() => props.todos.map((todo) => ({ todo, primaryDue: getPrimaryDue(todo) })));

const { mutate: toggleTodo } = useTodoToggle();
const modalStore = useModalStore();
function openTodoDetails(todo: Todo) {
  modalStore.onOpen("todoDetails", todo.id);
}

const isMobile = useIsMobile();
const visibleDescription = ref<string>("");
const showingDescription = (todo: Todo) => {
  return visibleDescription.value === todo.id;
};

function handleClick(todo: Todo) {
  if (isMobile.value) {
    openTodoDetails(todo);
  } else {
    if (todo.description) {
      showingDescription(todo)
        ? (visibleDescription.value = "")
        : (visibleDescription.value = todo.id);
    }
  }
}
</script>
<template>
  <ul class="scrollbar-thin h-full min-h-0 w-full overflow-auto">
    <TransitionGroup v-if="variant === 'normal'" name="list">
      <li
        v-for="{ todo, primaryDue } in rows"
        :key="todo.id"
        class="group/todo row-divider first:border-t-0 py-3.5 px-2 rounded hover:bg-muted transition-colors"
        :class="cn(showingDescription(todo) && 'bg-muted')"
        data-testid="todoItem"
        @click="handleClick(todo)"
      >
        <div class="flex gap-4 items-center">
          <UCheckbox
            @click.stop
            :aria-label="`Mark ${todo.title} as ${todo.isCompleted ? 'incomplete' : 'complete'}`"
            :model-value="todo.isCompleted"
            size="xl"
            @update:modelValue="toggleTodo({ todoId: todo.id, complete: Boolean($event) })"
          />

          <div class="flex flex-col gap-1 items-start">
            <span class="text-sm">
              {{ todo.title }}
            </span>
            <span class="mono-label">
              <span v-if="primaryDue" :class="cn(primaryDue.overdue && 'text-error')">
                {{ primaryDue.label }}
              </span>
            </span>
          </div>

          <div class="ml-auto flex shrink-0 items-center gap-1">
            <div class="flex size-8 items-center justify-center">
              <UButton
                v-if="todo.description && !isMobile"
                aria-label="Toggle description"
                :aria-expanded="showingDescription(todo)"
                @click.stop="handleClick(todo)"
                variant="ghost"
                color="neutral"
                square
              >
                <Icon
                  name="chevronDown"
                  :class="cn('transition duration-200', showingDescription(todo) && 'rotate-180')"
                />
              </UButton>
            </div>

            <!-- ResponsiveDropdown renders a headless root, so @click.stop must sit on a real element -->
            <div @click.stop>
              <TodoResponsiveMenu :todo="todo" />
            </div>
          </div>
        </div>

        <div v-if="showingDescription(todo)">
          <p class="ml-9 mt-2 text-sm text-muted-foreground">
            {{ todo.description }}
          </p>
        </div>
      </li>
    </TransitionGroup>

    <TransitionGroup v-else-if="variant === 'minimal'" name="list">
      <li
        tabindex="2"
        role="listitem"
        v-for="todo in props.todos"
        :key="todo.id"
        class="group/todo row-divider flex gap-3 items-center first:border-t-0 py-2.5 px-2 rounded hover:bg-muted transition-colors"
        :class="cn(showingDescription(todo) && 'bg-muted')"
        data-testid="todoItem"
        @click="handleClick(todo)"
      >
        <UCheckbox
          :aria-label="`Mark ${todo.title} as ${todo.isCompleted ? 'incomplete' : 'complete'}`"
          @click.stop
          :model-value="todo.isCompleted"
          size="xl"
          @update:modelValue="toggleTodo({ todoId: todo.id, complete: Boolean($event) })"
        />

        <span class="text-sm text-muted line-through truncate">
          {{ todo.title }}
        </span>

        <AppMonoLabel v-if="todo.completedData?.date" class="font-mono ml-auto shrink-0">
          done {{ formatDate(todo.completedData.date) }}</AppMonoLabel
        >

        <!-- ResponsiveDropdown renders a headless root, so @click.stop must sit on a real element -->
        <div @click.stop><TodoResponsiveMenu :todo="todo" class="" /></div>
      </li>
    </TransitionGroup>
  </ul>
</template>
