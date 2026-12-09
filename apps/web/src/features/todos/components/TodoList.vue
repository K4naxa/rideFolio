<script setup lang="ts">
import type { Todo } from "@repo/validation";
import { computed, useTemplateRef } from "vue";
import { useScrollShadow } from "@nuxt/ui/composables";
import { useIntersectionObserver } from "@vueuse/core";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { cn } from "@/lib/utils.ts";
import { useTodoToggle } from "@/features/todos/queries/todo-mutations.ts";
import { getDueSignals } from "@/features/todos/composables/useTodoDueFormatting.ts";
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

// The preview is too narrow for both deadlines, so it shows one: overdue wins, then the calendar.
const dueById = computed(
  () =>
    new Map(
      props.todos.map((todo) => {
        const signals = getDueSignals(todo);
        return [todo.id, signals.find((signal) => signal.overdue) ?? signals[0]];
      }),
    ),
);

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
    class="relative scrollbar-thin flex min-h-0 flex-1 scrollbar-gutter-stable flex-col overflow-y-auto"
    :style="style"
  >
    <Transition name="fade" mode="out-in">
      <ul :key="groupKey">
        <TransitionGroup name="list" :appear="false">
          <!-- Same row skeleton as NeedsAttentionRow; the checkbox takes the icon's slot and
               can't nest inside the button, so the hover surface sits on the wrapper. -->
          <li v-for="todo in props.todos" :key="todo.id" data-testid="todoItem" class="row-divider-inset">
            <div class="flex items-center gap-3 px-4 transition-colors hover:bg-muted">
              <UCheckbox
                :aria-label="`Mark ${todo.title} as ${todo.isCompleted ? 'incomplete' : 'complete'}`"
                :model-value="todo.isCompleted"
                size="xl"
                :ui="{ base: 'rounded-full' }"
                class="shrink-0"
                @update:modelValue="toggleTodo({ todoId: todo.id, complete: Boolean($event) })"
              />

              <button
                type="button"
                :aria-label="[todo.title, dueById.get(todo.id)?.label].filter(Boolean).join(', ')"
                class="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded py-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
                @click="openTodoDetails(todo.id)"
              >
                <span
                  class="flex-1 truncate leading-snug"
                  :class="todo.isCompleted ? 'text-muted line-through' : 'text-default'"
                >
                  {{ todo.title }}
                </span>

                <span
                  v-if="dueById.get(todo.id)"
                  :class="
                    cn(
                      'ml-auto inline-flex shrink-0 items-center gap-1 mono-data text-[13px] text-muted',
                      dueById.get(todo.id)!.overdue && 'text-error',
                    )
                  "
                >
                  <Icon :name="dueById.get(todo.id)!.icon" class="size-3 shrink-0" />
                  {{ dueById.get(todo.id)!.text }}
                </span>
              </button>
            </div>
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
