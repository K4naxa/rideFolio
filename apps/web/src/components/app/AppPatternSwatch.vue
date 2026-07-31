<script setup lang="ts">
/**
 * AppPatternSwatch — log-type identity without colour.
 *
 * WHAT IT IS
 * The design does not colour-code log types. Refill, maintenance, notes and
 * todo all render in the same neutral grays; they are told apart by uppercase
 * mono labels and by a diagonal hatch texture. This component is that texture.
 *
 * USE IT FOR
 *  - The leading thumbnail on a timeline or activity row
 *  - A legend swatch next to a filter or chart series
 *  - Any placeholder surface standing in for a typed item
 *
 * DO NOT USE IT FOR
 *  - Conveying the type on its own. The patterns are deliberately subtle and
 *    several are hard to tell apart at small sizes or for low-vision users.
 *    Always pair the swatch with its text label — the label is the identity,
 *    the swatch is reinforcement. That is why `type` also sets an aria-label.
 *  - Decoration on untyped surfaces. Use the `hatch-surface` utility directly
 *    if you just want texture.
 *
 * OPEN DECISION
 * §7A of the migration plan has not been settled: whether to follow the design
 * exactly (patterns only), keep a small colour cue on timeline rows, or retain
 * the four legacy hue tokens. This component implements the design-faithful
 * option. If the hybrid wins, add a `tint` prop here rather than reintroducing
 * `--color-refill` and friends at call sites.
 */
import { computed, type HTMLAttributes } from "vue";
import { cn } from "@/lib/utils.ts";

export type SwatchType = "refill" | "maintenance" | "notes" | "todo";
type Size = "xs" | "sm" | "md" | "lg";

const props = withDefaults(
  defineProps<{
    type: SwatchType;
    size?: Size;
    /** Set false when an adjacent label already names the type. */
    labelled?: boolean;
    class?: HTMLAttributes["class"];
  }>(),
  { size: "md", labelled: true },
);

/**
 * Each type gets a distinct angle and stripe rhythm rather than a distinct
 * hue. Stops reference --hatch-fg/--hatch-bg from the `hatch-surface` utility,
 * so all four re-theme between light and dark for free.
 */
const PATTERN: Record<SwatchType, string> = {
  refill:
    "repeating-linear-gradient(135deg, var(--hatch-fg) 0 5px, var(--hatch-bg) 5px 10px)",
  maintenance:
    "repeating-linear-gradient(45deg, var(--hatch-fg) 0 5px, var(--hatch-bg) 5px 10px)",
  notes: "repeating-linear-gradient(90deg, var(--hatch-fg) 0 4px, var(--hatch-bg) 4px 8px)",
  // Crosshatch — the densest of the four, so completed work reads as "filled in".
  todo:
    "repeating-linear-gradient(135deg, var(--hatch-fg) 0 2px, transparent 2px 6px)," +
    "repeating-linear-gradient(45deg, var(--hatch-fg) 0 2px, var(--hatch-bg) 2px 6px)",
};

const SIZE: Record<Size, string> = {
  xs: "size-5 rounded-sm",
  sm: "size-7 rounded-sm",
  md: "size-9 rounded-md",
  lg: "size-12 rounded-lg",
};

const style = computed(() => ({ backgroundImage: PATTERN[props.type] }));
</script>

<template>
  <span
    :class="cn('hatch-surface border-default shrink-0 border', SIZE[props.size], props.class)"
    :style="style"
    :role="props.labelled ? 'img' : undefined"
    :aria-label="props.labelled ? props.type : undefined"
    :aria-hidden="props.labelled ? undefined : true"
  />
</template>
