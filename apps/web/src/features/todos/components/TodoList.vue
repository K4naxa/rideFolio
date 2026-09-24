<script setup lang="ts">
import type { Todo } from "@repo/validation";
import { useTemplateRef } from "vue";
import { useScrollShadow } from "@nuxt/ui/composables";
import { useIntersectionObserver } from "@vueuse/core";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { formatDate } from "@/lib/utils/date.ts";
import { useTodoToggle } from "@/features/todos/queries/todo-mutations.ts";
import { useModalStore } from "@/stores/modal.ts";

const props = defineProps<{
  todos: Todo[];
  canLoadMore: boolean;
  showVehicleName?: boolean;
  // Identity of the list's source (e.g. vehicleId). When it changes the whole
  // list cross-fades instead of animating every row in/out individually.
  groupKey?: string;
}>();
const emit = defineEmits(["loadMore"]);

const { mutate: toggleTodo } = useTodoToggle();

const modalStore = useModalStore();
function openTodoDetails(todoId: string) {
  modalStore.onOpen("todoDetails", todoId);
}

const wrapperEl = useTemplateRef("wrapper");
const { style } = useScrollShadow(wrapperEl);

const sentinelEl = useTemplateRef("sentinel");
const isMobile = useIsMobile();

useIntersectionObserver(
  sentinelEl,
  ([entry]) => {
    if (isMobile.value) return;
    if (entry?.isIntersecting && props.canLoadMore) {
      emit("loadMore");
    }
  },
  {
    root: wrapperEl,
  },
);
</script>

<template>
  <!--
    This element is both the flex child and the scroll container: `min-h-0`
    defeats the flex `min-height: auto` floor so it can shrink to the parent's
    height, which is what gives it something to scroll.

    `scrollbar-gutter: stable` reserves the bar's width up front so rows don't
    jump sideways the moment "Show more" makes the list overflow. The consumer
    owns the gutter's position — see TodoPreviewSection.
  -->
  <div
    ref="wrapper"
    class="scrollbar-thin relative flex min-h-0 flex-1 flex-col overflow-y-auto [scrollbar-gutter:stable]"
    :style="style"
  >
    <Transition name="fade" mode="out-in">
      <ul :key="groupKey" class="space-y-2">
        <TransitionGroup name="list" :appear="false">
          <li
            v-for="todo in props.todos"
            :key="todo.id"
            data-testid="todoItem"
            class="flex gap-2.5 cursor-pointer hover:text-primary py-2 group items-center"
            @click="openTodoDetails(todo.id)"
          >
            <UCheckbox
              @click.stop
              :model-value="todo.isCompleted"
              size="xl"
              class="group-hover:border-brand!"
              @update:modelValue="toggleTodo({ todoId: todo.id, complete: Boolean($event) })"
            />

            <span class="hover:text-primary text-sm">
              {{ todo.title }}
            </span>

            <SectionHeader
              v-if="todo.dueDate"
              class="mono-data ml-auto"
              :class="todo.dueDate.overdue || todo.dueOdometer?.overdue ? 'text-error ' : ''"
            >
              {{ formatDate(todo.dueDate.date) }}
            </SectionHeader>
          </li>
        </TransitionGroup>
      </ul>
    </Transition>

    <!-- real element to observe, outside the TransitionGroup -->
    <div v-if="canLoadMore" ref="sentinel" class="flex shrink-0 justify-center">
      <UButton
        variant="link"
        color="neutral"
        class="w-full justify-center text-center"
        label="Show more"
        @click="emit('loadMore')"
      />
    </div>
  </div>
</template>
