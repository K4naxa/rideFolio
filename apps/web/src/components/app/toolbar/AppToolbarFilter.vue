<script setup lang="ts">
/**
 * One filter (or the sort) in an AppToolbar, declared once and drawn for
 * whichever surface it lands on:
 *
 *  - in the desktop row, a button naming the current value — "Last 30 days",
 *    not "Date", so you need not open it to see what it is doing — that opens
 *    the panel in a popover;
 *  - in the phone sheet, a labelled section with the panel inline.
 *
 * The default slot is the panel. It receives `close`, which a single-choice
 * panel (the sort) calls after a pick; in the sheet it is a no-op, because the
 * sheet's own button is what closes it there.
 *
 * The button has a fixed width (`width`) so a changing value never shoves its
 * neighbours; long values truncate.
 */
import { cn } from "@/lib/utils.ts";
import { AppIcons, type AppIconName } from "@/assets/AppIcons.ts";
import AppMonoLabel from "@/components/app/AppMonoLabel.vue";
import { useToolbarSurface } from "./toolbarSurface.ts";

withDefaults(
  defineProps<{
    /** The dimension: the sheet's section title and the button's accessible name. */
    label: string;
    /** The current value, shown on the button. */
    summary: string;
    icon?: AppIconName;
    /** Narrowed away from the default — draws the button filled. */
    active?: boolean;
    /** The button's fixed width. */
    width?: string;
    /** The popover panel's box; list panels want a width and row padding. */
    panelClass?: string;
  }>(),
  { icon: undefined, active: false, width: "w-44", panelClass: "w-72 py-1 [--row-px:0.75rem]" },
);

const surface = useToolbarSurface();
const noop = () => {};
</script>

<template>
  <section v-if="surface === 'sheet'" class="flex flex-col gap-2.5">
    <AppMonoLabel>{{ label }}</AppMonoLabel>
    <div class="[--row-px:0.25rem]">
      <slot :close="noop" />
    </div>
  </section>

  <UPopover v-else :content="{ align: 'start' }">
    <UButton
      variant="outline"
      active-variant="subtle"
      color="neutral"
      size="lg"
      type="button"
      :active="active"
      :aria-label="`${label}: ${summary}`"
      :class="cn('shrink-0 justify-start', width)"
    >
      <component :is="AppIcons[icon]" v-if="icon" class="text-dimmed size-4 shrink-0" aria-hidden="true" />
      <span class="truncate">{{ summary }}</span>
      <component :is="AppIcons.chevronDown" class="text-dimmed ml-auto size-4 shrink-0" aria-hidden="true" />
    </UButton>

    <template #content="{ close }">
      <div :class="panelClass">
        <slot :close="close" />
      </div>
    </template>
  </UPopover>
</template>
