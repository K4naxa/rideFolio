import { api } from "@/lib/api";
import { queryKeys } from "@/lib/queries/queryKeys";
import type { Notification } from "@repo/validation";

/**
 * Cache identity + fetcher for the notification list. Auth gating lives in
 * `useNotifications`, which is the only caller — components go through the
 * composable so the unread counts stay derived in one place.
 */
export const notificationsQueryOptions = () => ({
  queryKey: queryKeys.notification.all,
  queryFn: async () => {
    const res = await api.get<Notification[]>("/notifications");
    return res.data;
  },
});
