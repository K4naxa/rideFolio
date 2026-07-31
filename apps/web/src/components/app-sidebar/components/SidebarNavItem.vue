<script setup lang="ts">
/**
 * SidebarNavItem — one icon+label row in a sidebar group.
 *
 * WHAT IT IS
 * The design's navigation row: 8px/9px padding, 10px radius, a 14px icon and a
 * medium 13px label. Active rows lift onto the elevated surface; idle rows sit
 * flat and muted.
 *
 * USE IT FOR
 *  - Rows in the NAVIGATE group, and for sidebar actions such as "Send
 *    feedback" that look like navigation but open a modal
 *
 * DO NOT USE IT FOR
 *  - Vehicle and group rows. Those carry a thumbnail and a second line, so
 *    AppSidebar renders them directly.
 *
 * WHY RouterLink `custom`
 * Vue Router's `active-class` appends a class at runtime, which cannot be
 * merged by `cn` — the idle `text-muted` and the active `text-highlighted`
 * would both be present and the winner would depend on stylesheet order rather
 * than on intent. Taking `isActive` from the scoped slot lets us pick exactly
 * one set of classes.
 */
import { type Component } from "vue";
import { cn } from "@/lib/utils.ts";

const props = defineProps<{
  label: string;
  /** A lucide component from `AppIcons`, not an icon name string. */
  icon: Component;
  /** Route target. Omit to render a button and listen for `select`. */
  to?: string;
}>();

const emit = defineEmits<{ select: [] }>();

const BASE =
  "flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-sm font-medium transition-colors duration-75 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50";
const ACTIVE = "bg-elevated text-highlighted";
const IDLE = "text-muted hover:bg-elevated/60 hover:text-default";
</script>

<template>
  <RouterLink v-if="props.to" v-slot="{ href, isActive, navigate }" :to="props.to" custom>
    <a :href="href" :class="cn(BASE, isActive ? ACTIVE : IDLE)" @click="navigate">
      <component :is="props.icon" class="size-3.5 shrink-0" />
      <span class="truncate">{{ props.label }}</span>
    </a>
  </RouterLink>

  <button v-else type="button" :class="cn(BASE, IDLE)" @click="emit('select')">
    <component :is="props.icon" class="size-3.5 shrink-0" />
    <span class="truncate">{{ props.label }}</span>
  </button>
</template>
