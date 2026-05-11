import { useNotificationsQuery } from "@/lib/queries/notifications/notification-queries.ts";
import { computed, ref } from "vue";

const isOpen = ref(false);

export function useNotifications() {
  const { data: notifications, isLoading: isLoadingNotifications } = useNotificationsQuery();

  const hasUnreadNotifications = computed(
    () => notifications.value?.some((notification) => !notification.isRead) ?? false,
  );

  return {
    isOpen,
    notifications,
    isLoadingNotifications,
    hasUnreadNotifications,
  };
}
