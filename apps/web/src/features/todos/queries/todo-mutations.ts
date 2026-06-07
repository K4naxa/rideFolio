import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/queries/queryKeys.ts";
import { type BaseTodo, type TodoSchemaType } from "@repo/validation";
import { useMutation, useQueryClient } from "@tanstack/vue-query";
import { useToast } from "@nuxt/ui/composables";
import { AppIcons } from "@/assets/AppIcons.ts";

export function useTodoCreate() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (data: TodoSchemaType) => {
      const response = await api.post<BaseTodo>("/todos", data);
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
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async ({ todoId, data }: { todoId: string; data: TodoSchemaType }) => {
      const response = await api.put<BaseTodo>(`/todos/${todoId}`, data);
      return response.data;
    },
    onSuccess: (updatedTodo) => {
      if (updatedTodo.isCompleted) {
        queryClient.invalidateQueries({ queryKey: queryKeys.timelines.all });
        // Replace old with new one in completed todos cache
        queryClient.setQueryData<BaseTodo[]>(queryKeys.todos.completed, (old) => {
          if (!old) return old;
          return old.map((todo) => (todo.id === updatedTodo.id ? updatedTodo : todo));
        });
      } else {
        // Replace old with new one in active todos cache
        queryClient.setQueryData<BaseTodo[]>(queryKeys.todos.active, (old) => {
          if (!old) return old;
          return old.map((todo) => (todo.id === updatedTodo.id ? updatedTodo : todo));
        });
      }
      // Always update details cache
      queryClient.invalidateQueries({ queryKey: queryKeys.todos.byId(updatedTodo.id) });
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
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async ({ todoId, complete }: { todoId: string; complete: boolean }) => {
      const response = await api.patch<BaseTodo>(`/todos/${todoId}/toggle`, { complete });
      return response.data;
    },
    onSuccess: (updatedTodo) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.timelines.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.todos.byId(updatedTodo.id) });

      queryClient.invalidateQueries({ queryKey: queryKeys.todos.active });
      queryClient.invalidateQueries({ queryKey: queryKeys.todos.completed });
    },
    onError: (error) => {
      console.error("Todo API: Toggle Error  ", error);
      toast.add({
        title: "Error toggling the Todo item",
        description: "Something went wrong. Please try again later.",
        color: "error",
        icon: AppIcons.error,
      });
    },
  });
}

export function useTodoDelete() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (variables: { todoId: string; vehicleId: string }) => {
      const response = await api.delete(`/todos/${variables.todoId}`);
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.todos.byId(variables.todoId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.todos.active });
      queryClient.invalidateQueries({ queryKey: queryKeys.todos.completed });
      queryClient.invalidateQueries({ queryKey: queryKeys.timelines.all });
    },
    onError: (error) => {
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
