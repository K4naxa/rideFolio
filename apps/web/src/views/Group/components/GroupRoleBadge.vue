<script setup lang="ts">
import { getGroupMemberRoleLabel, type GroupMemberRoleCode } from "@repo/validation";

/**
 * A member's role as a quiet pill. Only the owner gets the accent tint: it is the one role
 * that is unique in a group, so it is the one worth spotting in a list.
 */
defineProps<{ role: GroupMemberRoleCode }>();
</script>

<template>
  <UBadge
    :label="getGroupMemberRoleLabel(role)"
    size="md"
    :color="role === 'OWNER' ? 'primary' : 'neutral'"
    :variant="role === 'MEMBER' ? 'outline' : 'soft'"
    class="shrink-0 rounded-full px-2"
  />
</template>
