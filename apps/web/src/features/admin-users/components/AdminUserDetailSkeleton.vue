<script setup lang="ts">
/**
 * AdminUserDetail's first load, built from the same groups and rows so nothing
 * shifts when the data lands. Labels that never change (row names, group
 * captions, icons) are real; only the values are placeholders.
 */
import { AppIcons } from "@/assets/AppIcons.ts";

// Fixed, uneven heights so the bars read as a chart rather than a block.
const BARS = [55, 20, 70, 60, 25, 45, 80, 40, 50, 35, 65, 45];
const ACCOUNT = [
  { label: "Joined", icon: AppIcons.calendar },
  { label: "Last active", icon: AppIcons.clock },
  { label: "Email", icon: AppIcons.mail },
  { label: "Groups", icon: AppIcons.users },
];
const TOTALS = [
  { label: "Refills", icon: AppIcons.refill, tone: "text-refill" },
  { label: "Services", icon: AppIcons.service, tone: "text-service" },
  { label: "Notes", icon: AppIcons.notes, tone: "text-note" },
  { label: "To-dos", icon: AppIcons.todo, tone: "text-todo" },
];
const PLAN = [
  { label: "Plan", icon: AppIcons.subscription },
  { label: "Vehicles", icon: AppIcons.car },
  { label: "Storage", icon: AppIcons.database },
];

const row = "row-divider-inset flex min-h-11 items-center gap-3 px-4 py-2.5";
const tile = "grid size-7 shrink-0 place-items-center rounded-md bg-elevated text-muted";
</script>

<template>
  <div class="flex flex-col gap-7" aria-busy="true">
    <span class="sr-only">Loading user</span>

    <div class="flex flex-col items-center gap-3 pt-2">
      <USkeleton class="size-20 rounded-2xl" />
      <div class="flex flex-col items-center gap-0.5">
        <div class="text-xl leading-snug"><USkeleton class="inline-block h-5.5 w-40 align-middle" /></div>
        <div class="text-sm"><USkeleton class="inline-block h-3.5 w-52 max-w-full align-middle" /></div>
      </div>
      <USkeleton class="h-6 w-20 rounded-full" />
    </div>

    <div class="flex flex-col gap-2">
      <span class="px-4 mono-label">Account</span>
      <div class="overflow-hidden rounded-xl border border-default surface-2">
        <div v-for="r in ACCOUNT" :key="r.label" :class="row">
          <span :class="tile"><component :is="r.icon" class="size-4" aria-hidden="true" /></span>
          <span class="flex-1 text-sm text-default">{{ r.label }}</span>
          <USkeleton class="h-4 w-20" />
        </div>
      </div>
    </div>

    <div class="flex flex-col gap-2">
      <span class="px-4 mono-label">Activity</span>
      <div class="overflow-hidden rounded-xl border border-default surface-2">
        <div class="flex flex-col gap-3 px-4 pt-3.5 pb-3">
          <div class="text-sm"><USkeleton class="inline-block h-4 w-36 align-middle" /></div>
          <div class="flex h-12 items-end gap-1.5">
            <USkeleton
              v-for="(height, i) in BARS"
              :key="i"
              class="flex-1 rounded-sm"
              :style="{ height: `${height}%` }"
            />
          </div>
        </div>
        <div class="row-divider">
          <div v-for="t in TOTALS" :key="t.label" :class="row">
            <span :class="tile"><component :is="t.icon" :class="['size-4', t.tone]" aria-hidden="true" /></span>
            <span class="flex-1 text-sm text-default">{{ t.label }}</span>
            <USkeleton class="h-4 w-8" />
          </div>
        </div>
      </div>
    </div>

    <div class="flex flex-col gap-2">
      <span class="px-4 mono-label">Vehicles</span>
      <div class="overflow-hidden rounded-xl border border-default surface-2">
        <div v-for="i in 2" :key="i" class="row-divider-inset flex min-h-15 items-center gap-3 px-4 py-2.5">
          <USkeleton class="size-9 shrink-0 rounded-lg" />
          <div class="flex min-w-0 flex-1 flex-col gap-0.5">
            <div class="text-sm"><USkeleton class="inline-block h-4 w-32 max-w-full align-middle" /></div>
            <div class="text-xs"><USkeleton class="inline-block h-3 w-24 align-middle" /></div>
          </div>
          <USkeleton class="h-3.5 w-14 shrink-0" />
        </div>
      </div>
    </div>

    <div class="flex flex-col gap-2">
      <span class="px-4 mono-label">Plan and limits</span>
      <div class="overflow-hidden rounded-xl border border-default surface-2">
        <div v-for="r in PLAN" :key="r.label" :class="row">
          <span :class="tile"><component :is="r.icon" class="size-4" aria-hidden="true" /></span>
          <span class="flex-1 text-sm text-default">{{ r.label }}</span>
          <USkeleton class="h-4 w-16" />
        </div>
      </div>
    </div>
  </div>
</template>
