<script setup lang="ts">
/**
 * AppCard — the design's base elevated surface.
 *
 * WHAT IT IS
 * `bg-elevated` + 1px alpha border + 10px radius. In dark that is #201F1E on
 * the #11100F page; in light it is a pure white card on the warm #F6F4EE page.
 * This is the dominant surface in the design (373 background uses).
 *
 * USE IT FOR
 *  - A plain content surface where you control the inner layout yourself
 *  - Wrapping a chart, a stat cluster, an empty state, a form section
 *  - Clickable tiles — set `interactive` for the hover/focus treatment
 *
 * PREFER UCard INSTEAD WHEN
 * You want the standard header / body / footer structure with the design's
 * 20px/16px padding. `UCard` is already themed to this exact surface in
 * vite.config.ts, so it is not a legacy component — it is the richer sibling.
 * Reach for AppCard when UCard's three-slot structure and fixed padding are
 * more than you need, which is most one-off panels.
 *
 * DO NOT USE IT FOR
 *  - Nesting a card inside a card. The design never does; use `row-divider`
 *    to separate regions within one surface instead.
 *  - One card per entry in a list. A run of separate surfaces reads as clutter
 *    and, inside a panel, as nested cards. Use one `padding="none"` card and
 *    separate the entries with `row-divider`.
 */
import { type HTMLAttributes } from "vue";
import { cn } from "@/lib/utils.ts";

type Padding = "none" | "sm" | "md" | "lg";

const props = withDefaults(
  defineProps<{
    /** `div` by default. Use `article`/`section` when the card is a landmark. */
    as?: string;
    /**
     * `md` (20px) matches the design's card padding. Use `none` when the card
     * holds a full-bleed child such as a chart, image or list.
     */
    padding?: Padding;
    /**
     * Adds hover and keyboard-focus affordances. Only set this when the whole
     * card is genuinely activatable — pair it with `as="button"` or a
     * RouterLink so it is reachable by keyboard, not just clickable.
     */
    interactive?: boolean;
    class?: HTMLAttributes["class"];
  }>(),
  { as: "div", padding: "md", interactive: false },
);

const PADDING: Record<Padding, string> = {
  none: "",
  sm: "p-3",
  md: "p-5",
  lg: "p-6",
};
</script>

<template>
  <component
    :is="props.as"
    :class="
      cn(
        'bg-elevated border-default rounded-lg border',
        PADDING[props.padding],
        props.interactive &&
          'hover:bg-accented hover:border-accented focus-visible:ring-primary/50 cursor-pointer transition-colors duration-75 focus:outline-none focus-visible:ring-2',
        props.class,
      )
    "
  >
    <slot />
  </component>
</template>
