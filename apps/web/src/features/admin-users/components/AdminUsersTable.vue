<script setup lang="ts">
/**
 * The desktop table. A plain <table> rather than UTable, which puts no `aria-sort`
 * on its headers; the classes follow the UTable theme in vite.config.ts.
 */
import { computed } from "vue";
import { format, formatDistanceToNowStrict, toDate } from "date-fns";
import type { AdminUserListItem, AdminUserSort } from "@repo/validation";
import { AppIcons } from "@/assets/AppIcons.ts";
import { cn } from "@/lib/utils.ts";
import AdminUserIdentity from "./AdminUserIdentity.vue";

/** `compact`: the details rail is open beside the table, so only the columns that identify a user stay. */
const props = defineProps<{ items: AdminUserListItem[]; stale?: boolean; selectedId?: string; compact?: boolean }>();
const sort = defineModel<AdminUserSort>("sort", { required: true });
const dir = defineModel<"asc" | "desc">("dir", { required: true });

function isOnline(lastActiveAt: Date | null) {
  if (!lastActiveAt) return false;
  const elapsed = Date.now() - toDate(lastActiveAt).getTime();
  return elapsed >= 0 && elapsed <= 5 * 60 * 1000;
}

/** First click sorts names A→Z and everything else newest/most first; the next click flips it. */
function toggleSort(key: AdminUserSort) {
  if (sort.value === key) {
    dir.value = dir.value === "asc" ? "desc" : "asc";
  } else {
    sort.value = key;
    dir.value = key === "name" ? "asc" : "desc";
  }
}

// Minimum widths fit each column's longest value, so columns don't shift between pages.
const COLUMNS: { label: string; sort?: AdminUserSort; class?: string; end?: boolean; wide?: boolean }[] = [
  { label: "User", sort: "name", class: "w-full" },
  { label: "Plan", class: "min-w-28" },
  { label: "Vehicles", sort: "vehicles", class: "min-w-28", end: true, wide: true },
  { label: "30-day logs", class: "min-w-32", end: true, wide: true },
  { label: "Last active", sort: "lastActiveAt", class: "min-w-36" },
  { label: "Joined", sort: "createdAt", class: "min-w-36", wide: true },
];
const columns = computed(() => (props.compact ? COLUMNS.filter((col) => !col.wide) : COLUMNS));
</script>

<template>
  <div class="overflow-x-auto rounded-lg border border-default surface-2">
    <table class="w-full border-collapse text-sm" :aria-busy="stale">
      <thead>
        <tr class="border-b border-default">
          <th
            v-for="col in columns"
            :key="col.label"
            scope="col"
            :aria-sort="col.sort && sort === col.sort ? (dir === 'asc' ? 'ascending' : 'descending') : undefined"
            :class="cn('h-11 px-4 text-left mono-label whitespace-nowrap', col.end && 'text-right', col.class)"
          >
            <button
              v-if="col.sort"
              type="button"
              :class="
                cn(
                  'group -mx-1.5 inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-1 uppercase outline-none',
                  'hover:text-default focus-visible:ring-2 focus-visible:ring-primary/50',
                  sort === col.sort && 'text-highlighted',
                  col.end && 'flex-row-reverse',
                )
              "
              @click="toggleSort(col.sort)"
            >
              {{ col.label }}
              <component
                :is="AppIcons.arrowUp"
                :class="
                  cn(
                    'size-3 transition-transform duration-150',
                    sort === col.sort ? 'opacity-100' : 'opacity-0 group-hover:opacity-50',
                    sort === col.sort && dir === 'desc' && 'rotate-180',
                  )
                "
                aria-hidden="true"
              />
            </button>
            <template v-else>{{ col.label }}</template>
          </th>
        </tr>
      </thead>

      <tbody :class="cn('transition-opacity duration-150', stale && 'opacity-60')">
        <tr
          v-for="user in items"
          :key="user.id"
          :class="
            cn(
              'relative border-b border-muted transition-colors last:border-b-0 hover:bg-elevated/60',
              user.id === selectedId && 'bg-elevated hover:bg-elevated',
            )
          "
        >
          <!-- max-w-0 + w-full: the user column takes the leftover width and truncates inside it. -->
          <td class="w-full max-w-0 min-w-64 px-4 py-3">
            <!-- Covers the whole row, so any cell opens the user; one tab stop per row. -->
            <RouterLink
              :to="{ name: 'admin-user', params: { userId: user.id } }"
              :aria-label="`Open ${user.name}`"
              :aria-current="user.id === selectedId ? 'page' : undefined"
              class="absolute inset-0 outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-inset"
            />
            <AdminUserIdentity :user="user" />
          </td>
          <td
            class="px-4 py-3 whitespace-nowrap"
            :class="
              user.plan.code === 'FREE'
                ? 'text-dimmed'
                : user.plan.code === 'STARTER'
                  ? 'text-success'
                  : user.plan.code === 'PRO'
                    ? 'text-primary'
                    : 'text-default'
            "
          >
            {{ user.plan.name }}
          </td>
          <td v-if="!compact" class="px-4 py-3 text-right whitespace-nowrap">
            <span class="mono-data" :class="!user.vehicleCount && 'text-dimmed'">{{ user.vehicleCount }}</span>
          </td>
          <td v-if="!compact" class="px-4 py-3 text-right whitespace-nowrap">
            <span class="mono-data" :class="!user.logs30d && 'text-dimmed'">{{ user.logs30d }}</span>
          </td>
          <td class="px-4 py-3 whitespace-nowrap" :class="user.lastActiveAt ? 'text-default' : 'text-dimmed'">
            <UBadge v-if="isOnline(user.lastActiveAt)" color="success" label="Online" />
            <template v-else>
              {{ user.lastActiveAt ? formatDistanceToNowStrict(user.lastActiveAt, { addSuffix: true }) : "Never" }}
            </template>
          </td>
          <td v-if="!compact" class="px-4 py-3 whitespace-nowrap text-muted">
            {{ format(user.createdAt, "d MMM yyyy") }}
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
