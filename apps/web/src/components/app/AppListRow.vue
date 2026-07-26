<script setup lang="ts">
/**
 * AppListRow — one entry in a list of things.
 *
 * WHAT IT IS
 * The design's 50-use list pattern: an elevated pill with its own border and
 * 10px radius, tighter than a card (14px/12px padding), laid out as
 * leading → content → trailing.
 *
 * USE IT FOR
 *  - Timeline entries, vehicle lists, shopping items, group members
 *  - Anything that repeats and can be tapped through to a detail view
 *
 * DO NOT USE IT FOR
 *  - Label/value pairs inside a detail panel — that is AppDetailRow, which is
 *    a divided text row, not a surface. The names are close; the difference is
 *    that AppListRow is a *thing you can open* and AppDetailRow is *a fact
 *    about a thing*.
 *  - A single item. One row on its own reads as a broken card; use AppCard.
 *
 * ACCESSIBILITY
 * `interactive` only paints the affordance. If the row navigates, pass
 * `as="button"` or `:as="RouterLink"` so it is focusable and announced — a
 * `div` with a click handler is invisible to keyboard and screen-reader users.
 * Wrap a group of these in a `<ul>`/`<li>` when they form a real list.
 */
import { type HTMLAttributes } from "vue";
import { cn } from "@/lib/utils.ts";

const props = withDefaults(
  defineProps<{
    /** `div` by default. Use `button`, `a` or RouterLink when the row acts. */
    as?: string;
    /** Hover + focus treatment. Pair with a real interactive `as`. */
    interactive?: boolean;
    /**
     * Vertically centres the three regions. Turn off for rows whose content
     * wraps to several lines, so the leading icon stays at the top.
     */
    align?: "center" | "start";
    class?: HTMLAttributes["class"];
  }>(),
  { as: "div", interactive: false, align: "center" },
);
</script>

<template>
  <component
    :is="props.as"
    :class="
      cn(
        'bg-elevated border-default flex w-full gap-2.5 rounded-lg border px-3.5 py-3 text-left',
        props.align === 'center' ? 'items-center' : 'items-start',
        props.interactive &&
          'hover:bg-accented hover:border-accented focus-visible:ring-primary/50 cursor-pointer transition-colors duration-75 focus:outline-none focus-visible:ring-2',
        props.class,
      )
    "
  >
    <!-- Icon, avatar or AppPatternSwatch identifying the row -->
    <slot name="leading" />

    <div class="min-w-0 flex-1">
      <slot />
    </div>

    <!-- Value, chevron, timestamp or action -->
    <slot name="trailing" />
  </component>
</template>
