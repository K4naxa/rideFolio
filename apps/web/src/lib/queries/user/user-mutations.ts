import { api, toFormData } from "@/lib/api";
import { queryKeys } from "@/lib/queries/queryKeys";
import { useMutation, useQueryClient } from "@tanstack/vue-query";
import type { ImageAsset, TBasicProfile, UserImageSchemaType } from "@repo/validation";

export function useUserPreferenceUpdate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (preference: { key: string; value: string }) => {
      const res = await api.patch("/users/preferences", {
        key: preference.key,
        value: preference.value,
      });
      return res.data;
    },
    mutationKey: ["update", "user-preference"],
    onSuccess: (data, variables) => {
      if (
        variables.key === "volumeUnit" ||
        variables.key === "consumptionUnitCode_distance" ||
        variables.key === "consumptionUnitCode_fuel"
      ) {
        queryClient.invalidateQueries({ queryKey: queryKeys.vehicles.all });
        queryClient.invalidateQueries({ queryKey: queryKeys.timelines.all });
      }
      queryClient.setQueryData(queryKeys.user.basicProfile, data);
    },
  });
}

export function useUserImageUpdate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (image: UserImageSchemaType) => {
      const res = await api.patch<TBasicProfile>("/users/image", toFormData(image));
      return res.data;
    },
    mutationKey: ["update", "user-image"],
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.user.basicProfile, data);
    },
  });
}

export function useUserImageDelete() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await api.delete("/users/image");
    },
    mutationKey: ["delete", "user-image"],
    onSuccess: () => {
      queryClient.setQueryData<TBasicProfile>(queryKeys.user.basicProfile, (old) => {
        if (!old) return old;
        return { ...old, image: null };
      });
    },
  });
}
