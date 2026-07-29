import { useAuth } from "@/lib/authClient";
import { notificationsQueryOptions } from "@/lib/queries/notifications/notification-queries.ts";
import { useQuery } from "@tanstack/vue-query";
import { computed, ref } from "vue";

// Module scope on purpose: the trigger and the drawer are siblings, so the open
// state has to outlive either one of them.
const isOpen = ref(false);

export function useNotifications() {
  const { isAuthenticated } = useAuth();

  const { data: notifications, isLoading: isLoadingNotifications } = useQuery({
    ...notificationsQueryOptions(),
    enabled: isAuthenticated,
  });

  const hasUnreadNotifications = computed(
    () => notifications.value?.some((notification) => !notification.isRead) ?? false,
  );

  const unreadNotificationCount = computed(
    () => notifications.value?.filter((notification) => !notification.isRead).length ?? 0,
  );

  return {
    isOpen,
    notifications,
    isLoadingNotifications,
    hasUnreadNotifications,
    unreadNotificationCount,
  };
}
