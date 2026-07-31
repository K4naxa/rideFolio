import { fetchApi } from "@/lib/api.ts";
import { queryKeys } from "@/lib/queries/queryKeys.ts";
import { handleEmpty } from "@/lib/queries/util.ts";
import type { CompletedTodoQuery, CompletedTodos, Todo } from "@repo/validation";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/vue-query";
import { computed, type MaybeRef, type MaybeRefOrGetter, toValue, unref } from "vue";
import { findTodoInCache } from "@/features/todos/todoUtils.ts";

export function useActiveTodos(options?: { vehicleId?: MaybeRefOrGetter<string | undefined> }) {
  const query = useQuery({
    queryKey: queryKeys.todos.active,
    queryFn: async () => await fetchApi<Todo[]>(`/todos/active`),
    staleTime: 1000 * 60 * 10,
  });

  return {
    ...query,
    data: computed(() => {
      const id = toValue(options?.vehicleId);
      // Membership is derived rather than spliced, so an optimistic toggle only has to flip
      // `isCompleted` on the row — it keeps its position and reappears there if the call fails.
      const todos = query.data.value?.filter((t) => !t.isCompleted);
      return id && todos ? todos.filter((t) => t.vehicleId === id) : todos;
    }),
  };
}

/**
 * Unlike active todos, this set is unbounded, so the server does the filtering and the
 * params live in the query key. `range` swaps keys rather than refetching one key, so
 * collapsing back to the preview is instant.
 */
export function useCompletedTodos(options?: {
  vehicleId?: MaybeRefOrGetter<string | undefined>;
  range?: MaybeRefOrGetter<CompletedTodoQuery["range"]>;
}) {
  const params = computed<CompletedTodoQuery>(() => ({
    vehicleId: toValue(options?.vehicleId),
    range: toValue(options?.range) ?? "recent",
  }));

  const query = useQuery({
    queryKey: computed(() => queryKeys.todos.completedFiltered(params.value)),
    queryFn: async () =>
      await fetchApi<CompletedTodos>(`/todos/completed`, { params: params.value }),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 10,
  });

  // Mirrors useActiveTodos: an optimistically un-completed row stays in `items` and is
  // filtered out here, so restoring it on failure costs one field flip and no reordering.
  const items = computed(() => query.data.value?.items.filter((t) => t.isCompleted));

  return {
    ...query,
    data: items,
    total: computed(() => {
      const data = query.data.value;
      if (!data) return 0;
      // `total` still counts the rows we are optimistically hiding until the refetch lands.
      return Math.max(0, data.total - (data.items.length - (items.value?.length ?? 0)));
    }),
  };
}

export function useTodoById(todoId: MaybeRef<string | undefined>) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: computed(() => queryKeys.todos.byId(handleEmpty(todoId))),
    queryFn: async () => await fetchApi<Todo>(`/todos/${unref(todoId)}`),
    enabled: computed(() => !!unref(todoId)),
    initialData: findTodoInCache(queryClient, unref(todoId)),
    initialDataUpdatedAt: () => queryClient.getQueryState(queryKeys.todos.active)?.dataUpdatedAt,
  });
}
