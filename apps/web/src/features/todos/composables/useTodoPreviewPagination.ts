import { computed, ref, type Ref } from "vue";
import type { BaseTodo } from "@repo/validation";

export const useTodoPreviewPagination = (todos: Ref<BaseTodo[] | undefined>) => {
  const dueTodoCount = computed(
    () => todos.value?.filter((t) => t.dueDate?.overdue || t.dueOdometer?.overdue).length ?? 0,
  );

  const initialItemCount = computed(() => Math.max(5, dueTodoCount.value));
  const extraItems = ref(0);
  const visibleItemCount = computed(() => initialItemCount.value + extraItems.value);

  const visibleTodos = computed(() => todos.value?.slice(0, visibleItemCount.value) ?? []);
  const canLoadMore = computed(() => visibleItemCount.value < (todos.value?.length ?? 0));

  function loadMore() {
    extraItems.value += 5;
    console.log("extraItems.value", extraItems.value);
  }

  return { visibleTodos, loadMore, canLoadMore };
};
