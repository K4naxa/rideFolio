import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/queries/queryKeys.ts";
import { type Todo, type TodoInput } from "@repo/validation";
import { useMutation, useQueryClient } from "@tanstack/vue-query";
import { useToast } from "@nuxt/ui/composables";
import { AppIcons } from "@/assets/AppIcons.ts";
import { findTodoInCache, patchTodoInCache } from "@/features/todos/todoUtils.ts";

/** Shared so overlapping toggles can be counted — only the last one reconciles. */
const TODO_TOGGLE_KEY = ["todos", "toggle"] as const;

export function useTodoCreate() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (data: TodoInput) => {
      const response = await api.post<Todo>("/todos", data);
      return response.data;
    },
    onSuccess: () => {
      // update active todos cache
      queryClient.invalidateQueries({ queryKey: queryKeys.todos.active });
    },
    onError: (error) => {
      console.error("Todo API: Creation Error  ", error);
      toast.add({
        title: "Error creating the Todo item",
        description: "Something went wrong. Please try again later.",
        color: "error",
        icon: AppIcons.error,
      });
    },
  });
}

export function useTodoUpdate() {
  const toast = useToast();
  return useMutation({
    mutationFn: async ({ todoId, data }: { todoId: string; data: TodoInput }) => {
      const response = await api.put<Todo>(`/todos/${todoId}`, data);
      return response.data;
    },
    onSettled: (todo, _, __, ___, context) => {
      context.client.invalidateQueries({ queryKey: queryKeys.todos.all });
    },
    onError: (error) => {
      console.error("Todo API: Update Error  ", error);
      toast.add({
        title: "Error updating the Todo item",
        description: "Something went wrong. Please try again later.",
        color: "error",
        icon: AppIcons.error,
      });
    },
  });
}

export function useTodoToggle() {
  const toast = useToast();
  return useMutation({
    mutationKey: TODO_TOGGLE_KEY,
    mutationFn: async ({ todoId, complete }: { todoId: string; complete: boolean }) => {
      const response = await api.patch<Todo>(`/todos/${todoId}/toggle`, { complete });
      return response.data;
    },
    onMutate: async ({ todoId, complete }, context) => {
      // Stop in-flight item fetches from resolving on top of the patch below.
      await context.client.cancelQueries({ queryKey: queryKeys.todos.all });

      const previous = findTodoInCache(context.client, todoId);

      // Membership is derived from `isCompleted`, so flipping the row in place is the whole
      // move — the item keeps its position and the rollback is the inverse flip.
      patchTodoInCache(context.client, todoId, { isCompleted: complete });

      // Un-completing is the one case the flip can't cover on its own: the item lives in a
      // completed variant, and the active list has no row to reveal.
      const insertedIntoActive =
        !complete &&
        previous !== undefined &&
        context.client.getQueryData<Todo[]>(queryKeys.todos.active) !== undefined;

      if (insertedIntoActive) {
        context.client.setQueryData<Todo[]>(queryKeys.todos.active, (old) => {
          if (!old || old.some((todo) => todo.id === todoId)) return old;
          return [{ ...previous, isCompleted: false }, ...old];
        });
      }

      return { wasCompleted: previous?.isCompleted, insertedIntoActive };
    },

    onError: (error, { todoId }, onMutateResult, context) => {
      // Both undos are scoped to this todo, so a failure never disturbs a toggle still in
      // flight — they resolve one row at a time instead of replaying whole-list snapshots.
      if (onMutateResult?.wasCompleted !== undefined) {
        patchTodoInCache(context.client, todoId, { isCompleted: onMutateResult.wasCompleted });
      }
      if (onMutateResult?.insertedIntoActive) {
        context.client.setQueryData<Todo[]>(queryKeys.todos.active, (old) =>
          old?.filter((todo) => todo.id !== todoId),
        );
      }

      console.error("Todo API: Toggle Error  ", error);
      toast.add({
        title: "Error toggling the Todo item",
        description: "Something went wrong. Please try again later.",
        color: "error",
        icon: AppIcons.error,
      });
    },

    onSettled: (_todo, error, _variables, _onMutateResult, context) => {
      // Rapid toggles overlap; letting each one invalidate would refetch the others mid-flight.
      if (context.client.isMutating({ mutationKey: TODO_TOGGLE_KEY }) > 1) return;

      context.client.invalidateQueries({ queryKey: queryKeys.todos.all });
      if (!error) context.client.invalidateQueries({ queryKey: queryKeys.timelines.all });
    },
  });
}

export function useTodoDelete() {
  const toast = useToast();
  return useMutation({
    mutationFn: async (variables: { todoId: string; vehicleId: string }) => {
      const response = await api.delete(`/todos/${variables.todoId}`);
      return response.data;
    },

    onSuccess: (_, variables, __, context) => {
      context.client.invalidateQueries({ queryKey: queryKeys.todos.all });
    },
    onError: (error, variables, context) => {
      console.error("Todo API: Delete Error  ", error);
      toast.add({
        title: "Error deleting the Todo item",
        description: "Something went wrong. Please try again later.",
        color: "error",
        icon: AppIcons.error,
      });
    },
  });
}
