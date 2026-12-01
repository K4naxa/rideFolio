<script setup lang="ts">
/** A feedback status as a pill: dot plus label, tinted per status. */
import type { FeedbackStatus } from "@repo/validation";
import { FEEDBACK_STATUS } from "../lib/feedbackStatus.ts";

defineProps<{ status: FeedbackStatus; size?: "sm" | "md" }>();
</script>

<template>
  <UBadge
    :color="FEEDBACK_STATUS[status].color"
    variant="soft"
    :size="size ?? 'md'"
    :class="['shrink-0 gap-1.5 rounded-full', FEEDBACK_STATUS[status].class]"
  >
    <span aria-hidden="true" class="size-1.5 rounded-full bg-current" />
    {{ FEEDBACK_STATUS[status].label }}
  </UBadge>
</template>
