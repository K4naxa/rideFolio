import { fetchApi } from "@/lib/api.ts";
import { useAuth } from "@/lib/authClient.ts";
import { queryKeys } from "@/lib/queries/queryKeys.ts";
import { handleEmpty } from "@/lib/queries/util.ts";
import type { BaseTodo } from "@repo/validation";
import { useQuery } from "@tanstack/vue-query";
import { computed, type MaybeRef, type MaybeRefOrGetter, toValue, unref } from "vue";

export function useTodosAll() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.todos.all,
    queryFn: async () => await fetchApi<BaseTodo[]>(`/todos/`),
    staleTime: 1000 * 60 * 10,
    enabled: computed(() => isAuthenticated.value),
  });
}

export function useActiveTodos(options?: { vehicleId?: MaybeRefOrGetter<string | undefined> }) {
  return useQuery({
    queryKey: queryKeys.todos.active,
    queryFn: async () => await fetchApi<BaseTodo[]>(`/todos/active`),
    staleTime: 1000 * 60 * 10,
    select: (todos) => {
      const id = toValue(options?.vehicleId);
      return id ? todos.filter((t) => t.vehicleId === id) : todos;
    },
  });
}

export function useCompletedTodos(options?: { vehicleId?: MaybeRefOrGetter<string | undefined> }) {
  return useQuery({
    queryKey: queryKeys.todos.completed,
    queryFn: async () => await fetchApi<BaseTodo[]>(`/todos/completed`),
    staleTime: 1000 * 60 * 10,
    select: (todos) => {
      const id = toValue(options?.vehicleId);
      return id ? todos.filter((t) => t.vehicleId === id) : todos;
    },
  });
}

export function useTodoById(todoId: MaybeRef<string | undefined>) {
  return useQuery({
    queryKey: computed(() => queryKeys.todos.byId(handleEmpty(todoId))),
    queryFn: async () => await fetchApi<BaseTodo>(`/todos/${unref(todoId)}`),
    enabled: computed(() => !!unref(todoId)),
  });
}
