<script setup lang="ts">
/**
 * One report in the feedback list: who sent it, the start of the message, how
 * long ago, and its status. The status shows on every row so the All tab reads
 * at a glance.
 */
import { formatDistanceToNowStrict } from "date-fns";
import { AppIcons } from "@/assets/AppIcons.ts";
import UserAvatar from "@/components/ui/UserAvatar.vue";
import type { AdminFeedback } from "@repo/validation";
import FeedbackStatusBadge from "./FeedbackStatusBadge.vue";

defineProps<{ item: AdminFeedback; selected?: boolean }>();
</script>

<template>
  <RouterLink
    :to="{ name: 'admin-feedback-item', params: { feedbackId: item.id } }"
    :aria-current="selected ? 'page' : undefined"
    class="row-divider-inset relative flex items-start gap-3 px-4 py-3.5 outline-none hover:bg-elevated focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-inset aria-[current=page]:bg-accented"
  >
    <UserAvatar :name="item.user.name" :image="item.user.image" class="size-9 rounded-lg" />

    <div class="flex min-w-0 flex-1 flex-col gap-0.5">
      <div class="flex min-w-0 items-center gap-1.5">
        <span class="truncate text-sm font-medium text-highlighted">{{ item.user.name }}</span>
        <span
          v-if="item.files?.length"
          class="flex shrink-0 items-center gap-0.5 text-xs text-muted tabular-nums"
          :aria-label="`${item.files.length} attachments`"
        >
          <UIcon :name="AppIcons.paperclip" class="size-3.5" />{{ item.files.length }}
        </span>
      </div>
      <p class="line-clamp-2 text-sm text-muted">{{ item.message }}</p>
    </div>

    <div class="flex shrink-0 flex-col items-end gap-1.5">
      <span class="text-xs text-muted tabular-nums">{{
        formatDistanceToNowStrict(new Date(item.createdAt), { addSuffix: true })
      }}</span>
      <FeedbackStatusBadge :status="item.status" size="sm" />
    </div>
  </RouterLink>
</template>
