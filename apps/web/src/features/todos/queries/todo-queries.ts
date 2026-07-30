import { fetchApi } from "@/lib/api.ts";
import { queryKeys } from "@/lib/queries/queryKeys.ts";
import { handleEmpty } from "@/lib/queries/util.ts";
import type { Todo } from "@repo/validation";
import { useQuery } from "@tanstack/vue-query";
import { computed, type MaybeRef, type MaybeRefOrGetter, toValue, unref } from "vue";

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
      const todos = query.data.value;
      return id && todos ? todos.filter((t) => t.vehicleId === id) : todos;
    }),
  };
}

export function useCompletedTodos(options?: { vehicleId?: MaybeRefOrGetter<string | undefined> }) {
  const query = useQuery({
    queryKey: queryKeys.todos.completed,
    queryFn: async () => await fetchApi<Todo[]>(`/todos/completed`),
    staleTime: 1000 * 60 * 10,
  });

  return {
    ...query,
    data: computed(() => {
      const id = toValue(options?.vehicleId);
      const todos = query.data.value;
      return id && todos ? todos.filter((t) => t.vehicleId === id) : todos;
    }),
  };
}

export function useTodoById(todoId: MaybeRef<string | undefined>) {
  return useQuery({
    queryKey: computed(() => queryKeys.todos.byId(handleEmpty(todoId))),
    queryFn: async () => await fetchApi<Todo>(`/todos/${unref(todoId)}`),
    enabled: computed(() => !!unref(todoId)),
  });
}
