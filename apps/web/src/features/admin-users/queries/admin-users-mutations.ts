import { useMutation, useQueryClient } from "@tanstack/vue-query";
import type { AdminBanUserInput, AdminGrantBenefitInput } from "@repo/validation";
import { api } from "@/lib/api.ts";
import { queryKeys } from "@/lib/queries/queryKeys.ts";

const adminUsersUrl = (userId: string) => `/admin/users/${encodeURIComponent(userId)}`;

/*
  Every action changes something the list, the details or the gift form show
  (banned tag, limits, held benefits), so each one refetches all admin user data.
*/
function useAdminUserAction<TVars extends { userId: string }>(request: (vars: TVars) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: request,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.admin.users.all }),
  });
}

export const useAdminUserSignOut = () =>
  useAdminUserAction(({ userId }: { userId: string }) => api.post(`${adminUsersUrl(userId)}/sign-out`));

export const useAdminUserBan = () =>
  useAdminUserAction(({ userId, ...body }: AdminBanUserInput & { userId: string }) =>
    api.post(`${adminUsersUrl(userId)}/ban`, body),
  );

export const useAdminUserUnban = () =>
  useAdminUserAction(({ userId }: { userId: string }) => api.post(`${adminUsersUrl(userId)}/unban`));

export const useAdminUserGift = () =>
  useAdminUserAction(({ userId, ...body }: AdminGrantBenefitInput & { userId: string }) =>
    api.post(`${adminUsersUrl(userId)}/grants`, body),
  );
