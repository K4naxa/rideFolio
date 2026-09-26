<script setup lang="ts">
import { useNotifications } from "@/lib/composables/useNotifications.ts";
import GroupInviteDialog from "@/features/groups/dialogs/GroupInviteDialog.vue";
import { useNotificationMarkAsRead } from "@/lib/queries/notifications/notification-mutations.ts";
import { computed, ref } from "vue";
import type { Notification, NotificationType } from "@repo/validation";
import { isNotificationType } from "@repo/validation";
import { formatDate } from "@/lib/utils/date";
import { AppIcons } from "@/assets/AppIcons.ts";

const { notifications } = useNotifications();
const { mutate: markAsRead } = useNotificationMarkAsRead();

const showGroupInviteModal = ref(false);
const groupInviteModalData = ref<Notification<"GROUP_INVITE"> | null>(null);

// One glyph per type, so the list can be scanned without reading every title.
const TYPE_ICONS: Record<NotificationType, string> = {
  GROUP_INVITE: "i-lucide-user-plus",
  GROUP_MEMBER_REMOVED: "i-lucide-user-minus",
  GROUP_ROLE_UPDATED: "i-lucide-shield-check",
  GROUP_VEHICLE_REMOVED: "i-lucide-car",
  GROUP_DISBANDED: "i-lucide-users",
};

// Inbox order: what still needs you on top, the rest below it.
const sections = computed(() => {
  const all = notifications.value ?? [];
  return [
    { key: "new", label: "New", items: all.filter((notification) => !notification.isRead) },
    { key: "earlier", label: "Earlier", items: all.filter((notification) => notification.isRead) },
  ].filter((section) => section.items.length > 0);
});

/** Compact, native-style age: "now", "5m", "3h", "2d", then a date. */
function timeAgo(date: string) {
  const minutes = Math.floor((Date.now() - new Date(date).getTime()) / 60_000);
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return formatDate(date, { dateStyle: undefined, day: "numeric", month: "short" });
}

function handleNotificationClick(notification: Notification) {
  if (notification.isRead) return;
  if (!notification.requiresAction) {
    markAsRead(notification.id);
    return;
  }

  if (isNotificationType(notification, "GROUP_INVITE")) {
    groupInviteModalData.value = notification;
    showGroupInviteModal.value = true;
  }
}
</script>

<template>
  <div v-if="sections.length">
    <section v-for="section in sections" :key="section.key" :aria-label="`${section.label} notifications`">
      <ul class="divide-default divide-y border-b border-default">
        <li v-for="notification in section.items" :key="notification.id">
          <!-- Unread rows are the only ones that do something on tap, so only they are buttons. -->
          <component
            :is="notification.isRead ? 'div' : 'button'"
            :type="notification.isRead ? undefined : 'button'"
            class="flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors"
            :class="
              !notification.isRead &&
              'hover:bg-elevated/50 active:bg-elevated focus-visible:bg-elevated/50 cursor-pointer focus-visible:outline-none'
            "
            @click="handleNotificationClick(notification)"
          >
            <span
              class="relative flex size-9 shrink-0 items-center justify-center rounded-full"
              :class="notification.isRead ? 'bg-muted text-muted' : 'bg-primary/10 text-primary'"
            >
              <UIcon :name="TYPE_ICONS[notification.type]" class="size-4.5" />
              <span
                v-if="!notification.isRead"
                class="bg-primary absolute -top-0.5 -right-0.5 size-2.5 rounded-full ring-2 ring-(--ui-bg)"
              />
              <span v-if="!notification.isRead" class="sr-only">Unread</span>
            </span>

            <span class="flex min-w-0 flex-1 flex-col gap-0.5">
              <span class="flex items-baseline gap-2">
                <span
                  class="truncate text-sm font-medium"
                  :class="notification.isRead ? 'text-toned' : 'text-highlighted'"
                >
                  {{ notification.title }}
                </span>
                <time :datetime="notification.createdAt" class="text-dimmed ml-auto shrink-0 text-xs tabular-nums">
                  {{ timeAgo(notification.createdAt) }}
                </time>
              </span>
              <span class="text-muted line-clamp-2 text-sm">{{ notification.message }}</span>

              <span
                v-if="!notification.isRead && notification.type === 'GROUP_INVITE'"
                class="text-primary mt-1.5 inline-flex items-center gap-1 text-sm font-medium"
              >
                Review invite
                <UIcon :name="AppIcons.chevronRight" class="size-4" />
              </span>
            </span>
          </component>
        </li>
      </ul>
    </section>
  </div>

  <UEmpty
    v-else
    variant="naked"
    icon="i-lucide-bell"
    title="You're all caught up"
    description="Group invites and updates will show up here."
    class="py-16"
  />

  <GroupInviteDialog
    v-if="groupInviteModalData"
    :notification="groupInviteModalData"
    v-model:open="showGroupInviteModal"
  />
</template>
