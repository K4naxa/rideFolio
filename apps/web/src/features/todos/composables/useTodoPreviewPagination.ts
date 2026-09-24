import { computed, ref, type Ref } from "vue";
import type { Todo } from "@repo/validation";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { compareTodoUrgency } from "@/features/todos/todoDueBuckets.ts";

/**
 * Mobile never scrolls the card — a scroller inside the page scroll fights the thumb —
 * so it shows a fixed number of the most urgent todos and hands the rest to "View all".
 * Desktop caps the card's height instead and pages inside it.
 */
const MOBILE_LIMIT = 5;

export const useTodoPreviewPagination = (todos: Ref<Todo[] | undefined>) => {
  const isMobile = useIsMobile();

  const sortedTodos = computed(() => [...(todos.value ?? [])].sort((a, b) => compareTodoUrgency(a, b)));

  const dueTodoCount = computed(
    () => todos.value?.filter((t) => t.dueDate?.overdue || t.dueOdometer?.overdue).length ?? 0,
  );

  const initialItemCount = computed(() => Math.max(10, dueTodoCount.value));
  const extraItems = ref(0);
  const visibleItemCount = computed(() =>
    isMobile.value ? MOBILE_LIMIT : initialItemCount.value + extraItems.value,
  );

  const visibleTodos = computed(() => sortedTodos.value.slice(0, visibleItemCount.value));
  const hiddenCount = computed(() => sortedTodos.value.length - visibleTodos.value.length);
  const canLoadMore = computed(() => !isMobile.value && hiddenCount.value > 0);

  const openTodos = computed(() => todos.value?.filter((t) => !t.isCompleted).length ?? 0);

  function loadMore() {
    extraItems.value += 10;
  }

  return { visibleTodos, loadMore, canLoadMore, openTodos };
};
