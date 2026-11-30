<script setup lang="ts">
/**
 * Avatar, name and email. Everyone is presumed active, so only the exceptions get a
 * tag after the name: Admin, Banned, Unverified.
 */
import type { AdminUserListItem } from "@repo/validation";
import UserAvatar from "@/components/ui/UserAvatar.vue";

defineProps<{ user: AdminUserListItem; large?: boolean }>();
</script>

<template>
  <div class="flex min-w-0 items-center gap-3">
    <UserAvatar :name="user.name" :image="user.image" :class="['rounded-lg', large ? 'size-10' : 'size-9']" />

    <div class="flex min-w-0 flex-col">
      <div class="flex min-w-0 items-center gap-1.5">
        <span :class="['truncate font-medium text-highlighted', large && 'text-sm']">{{ user.name }}</span>
        <UBadge v-if="user.role === 'admin'" size="sm" variant="outline" color="neutral" class="shrink-0 rounded-full">
          Admin
        </UBadge>
        <!-- The default 500 shades fail AA on white (yellow ~1.9:1, red ~3.8:1), so light mode uses 700. -->
        <UBadge
          v-if="user.banned"
          color="error"
          variant="soft"
          size="sm"
          class="shrink-0 rounded-full text-error-700 dark:text-error"
        >
          Banned
        </UBadge>
        <UBadge
          v-if="!user.emailVerified"
          color="warning"
          variant="soft"
          size="sm"
          class="shrink-0 rounded-full text-warning-700 dark:text-warning"
        >
          Unverified
        </UBadge>
      </div>
      <span class="truncate text-xs text-muted">{{ user.email }}</span>
    </div>
  </div>
</template>
