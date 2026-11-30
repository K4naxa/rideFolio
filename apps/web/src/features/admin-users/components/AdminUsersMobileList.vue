<script setup lang="ts">
/** Phones: one card of rows instead of the table. */
import { formatDistanceToNowStrict } from "date-fns";
import type { AdminUserListItem } from "@repo/validation";
import { cn } from "@/lib/utils.ts";
import AdminUserIdentity from "./AdminUserIdentity.vue";

defineProps<{ items: AdminUserListItem[]; stale?: boolean }>();
</script>

<template>
  <ul
    :aria-busy="stale"
    :class="
      cn(
        'surface-2 overflow-hidden rounded-lg border border-default transition-opacity duration-150',
        stale && 'opacity-60',
      )
    "
  >
    <li v-for="user in items" :key="user.id" class="row-divider-inset flex min-h-16 items-center gap-3 px-4 py-3">
      <div class="min-w-0 flex-1"><AdminUserIdentity :user="user" large /></div>
      <div class="flex shrink-0 flex-col items-end gap-1 text-xs">
        <span class="text-default">
          {{ user.lastActiveAt ? formatDistanceToNowStrict(user.lastActiveAt, { addSuffix: true }) : "Never" }}
        </span>
        <span
          :class="
            user.plan.code === 'FREE'
              ? 'text-dimmed'
              : user.plan.code === 'STARTER'
                ? 'text-success'
                : user.plan.code === 'PRO'
                  ? 'text-primary'
                  : 'text-default'
          "
          >{{ user.plan.name }}
        </span>
      </div>
    </li>
  </ul>
</template>
