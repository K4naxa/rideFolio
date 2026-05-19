import { api } from "@/lib/api";
import { queryKeys } from "@/lib/queries/queryKeys";
import type { ShoppingItem, ShoppingItemValues } from "@repo/validation";
import { useMutation, useQueryClient } from "@tanstack/vue-query";
import { useToast } from "@nuxt/ui/composables";
import { AppIcons } from "@/assets/AppIcons.ts";

function sortItems(items: ShoppingItem[]): ShoppingItem[] {
  return [...items].sort((a, b) => {
    //   sort by created At, oldest first
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });
}

export function useShoppingCreate() {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationKey: ["shopping-create-item"],
    mutationFn: async (data: ShoppingItemValues) => {
      const response = await api.post("/shopping-list", data);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData<ShoppingItem[]>(queryKeys.shoppingList.all, (old) => {
        if (!old) return [data];
        return sortItems([...old, data]);
      });
      queryClient.setQueryData<ShoppingItem[]>(queryKeys.shoppingList.byVehicle(data.vehicleId), (old) => {
        if (!old) return [data];
        return sortItems([...old, data]);
      });
    },
    onError: (error) => {
      toast.add({
        title: "Error creating Shopping List item",
        description: "Something went wrong. Please try again later.",
        icon: AppIcons.error,
        color: "error",
      });
      console.error("Error creating shopping list item: ", error);
    },
  });
}

export function useShoppingToggle() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationKey: ["shopping-toggle-item"],
    mutationFn: async ({ itemId, purchased }: { itemId: string; purchased: boolean }) => {
      const response = await api.patch(`/shopping-list/${itemId}/toggle`, {
        isPurchased: purchased,
      });
      return response.data;
    },
    onSuccess: (data: ShoppingItem) => {
      queryClient.setQueryData<ShoppingItem[]>(queryKeys.shoppingList.all, (old) => {
        if (!old) return old;
        const updatedItems = old.map((item) => (item.id === data.id ? data : item));
        return sortItems(updatedItems);
      });
      queryClient.setQueryData<ShoppingItem[]>(queryKeys.shoppingList.byVehicle(data.vehicleId), (old) => {
        if (!old) return old;
        const updatedItems = old.map((item) => (item.id === data.id ? data : item));
        return sortItems(updatedItems);
      });
    },
    onError: (error) => {
      toast.add({
        title: "Error toggling Shopping List item",
        description: "Something went wrong. Please try again later.",
        color: "error",
        icon: AppIcons.error,
      });
      console.error("Error toggling shopping list item: ", error);
    },
  });
}

export function useShoppingDelete() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationKey: ["shopping-delete-item"],
    mutationFn: async (variables: { itemId: string; vehicleId: string }) => {
      const response = await api.delete(`/shopping-list/${variables.itemId}`);
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.setQueryData<ShoppingItem[]>(queryKeys.shoppingList.all, (old) => {
        if (!old) return old;
        return old.filter((item) => item.id !== variables.itemId);
      });
      queryClient.setQueryData<ShoppingItem[]>(queryKeys.shoppingList.byVehicle(variables.vehicleId), (old) => {
        if (!old) return old;
        return old.filter((item) => item.id !== variables.itemId);
      });
    },
    onError: (error) => {
      toast.add({
        title: "Error deleting Shopping List item",
        description: "Something went wrong. Please try again later.",
        color: "error",
        icon: AppIcons.error,
      });
      console.error("SHOPPING LIST DELETION API ERROR: ", error);
    },
  });
}
