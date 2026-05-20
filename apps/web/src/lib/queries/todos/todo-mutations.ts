import { api } from "@/lib/api";
import { queryKeys } from "@/lib/queries/queryKeys";
import { type ActivityItem, type BaseTodo, type TodoSchemaType } from "@repo/validation";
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
    onSuccess: (newTodo) => {
      // update vehicle todos cache
      queryClient.setQueryData<BaseTodo[]>(queryKeys.todos.byVehicle(newTodo.vehicleId), (old) => {
        if (!old) return [newTodo];
        return [...old, newTodo];
      });
      // update all todos cache
      queryClient.setQueryData<BaseTodo[]>(queryKeys.todos.all, (old) => {
        if (!old) return [newTodo];
        return [...old, newTodo];
      });

      // update upcoming activity cache if the new todo has a due info
      if (newTodo.dueDate || newTodo.dueOdometer) {
        queryClient.invalidateQueries({ queryKey: queryKeys.user.upcomingActivity });
      }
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
      queryClient.invalidateQueries({ queryKey: queryKeys.timelines.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.todos.byId(updatedTodo.id) });

      // All todos - replace with new item
      queryClient.setQueryData<BaseTodo[]>(queryKeys.todos.all, (old) => {
        if (!old) return old;
        return old.map((todo) => (todo.id === updatedTodo.id ? updatedTodo : todo));
      });
      // Vehicle todos - replace with new item
      queryClient.setQueryData<BaseTodo[]>(queryKeys.todos.byVehicle(updatedTodo.vehicleId), (old) => {
        if (!old) return old;
        return old.map((todo) => (todo.id === updatedTodo.id ? updatedTodo : todo));
      });
      // Incoming activity - replace with new item
      if (updatedTodo.dueDate || updatedTodo.dueOdometer) {
        queryClient.invalidateQueries({ queryKey: queryKeys.user.upcomingActivity });
      } else {
        // if the updated no longer has due info, remove it from upcoming activity
        queryClient.setQueryData<ActivityItem[]>(queryKeys.user.upcomingActivity, (old) => {
          if (!old) return old;
          return old.filter((activity) => {
            return !(activity.type === "todo" && activity.data.id === updatedTodo.id);
          });
        });
      }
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

      // All todos - replace with new item
      queryClient.setQueryData<BaseTodo[]>(queryKeys.todos.all, (old) => {
        if (!old) return old;
        return old.map((todo) => (todo.id === updatedTodo.id ? updatedTodo : todo));
      });
      // Vehicle todos - replace with new item
      queryClient.setQueryData<BaseTodo[]>(queryKeys.todos.byVehicle(updatedTodo.vehicleId), (old) => {
        if (!old) return old;
        return old.map((todo) => (todo.id === updatedTodo.id ? updatedTodo : todo));
      });
      // Incoming activity - replace with new item
      if (updatedTodo.dueDate || updatedTodo.dueOdometer) {
        queryClient.invalidateQueries({ queryKey: queryKeys.user.upcomingActivity });
      } else {
        // if the updated no longer has due info, remove it from upcoming activity
        queryClient.setQueryData<ActivityItem[]>(queryKeys.user.upcomingActivity, (old) => {
          if (!old) return old;
          return old.filter((activity) => {
            return !(activity.type === "todo" && activity.data.id === updatedTodo.id);
          });
        });
      }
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
      queryClient.invalidateQueries({ queryKey: queryKeys.todos.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.todos.byVehicle(variables.vehicleId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.user.upcomingActivity });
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
