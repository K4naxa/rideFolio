<script setup lang="ts">
/**
 * AppSectionHeader — a mono caption above a block of content, with room for an
 * action on the right.
 *
 * WHAT IT IS
 * AppMonoLabel plus an optional trailing slot, spaced and baseline-aligned.
 * This is how the design introduces every region of a screen: "RECENT
 * ACTIVITY" on the left, a small text button or filter on the right.
 *
 * USE IT FOR
 *  - Titling a region within a page or card — activity groups, stat clusters,
 *    settings sections
 *  - Any heading that needs a paired action ("View all", "Add", a segmented
 *    filter)
 *
 * DO NOT USE IT FOR
 *  - Page titles. Those are real `h1`/`h2` elements styled by the base layer
 *    in main.css, in Space Grotesk rather than mono.
 *  - Modal or drawer titles — UModal and UDrawer already style their `title`
 *    slot for you.
 *
 * ACCESSIBILITY
 * Defaults to `h3`, not a span, because a section caption is a real heading.
 * Set `as` to match the surrounding outline — if the page `h1` is the vehicle
 * name and this titles a block inside a card under an `h2`, `h3` is right.
 * Only drop to `span` when the label is decorative and repeats nearby text.
 */
import { type HTMLAttributes } from "vue";

const props = withDefaults(
  defineProps<{
    /** Caption text. Omit and use the default slot for richer content. */
    title?: string;
    /** Heading level. Match the surrounding document outline. */
    as?: string;
    /** `sm` (12px) gives a standalone section more presence than `xs`. */
    size?: "xs" | "sm";
    class?: HTMLAttributes["class"];
  }>(),
  { as: "h3", size: "xs" },
);
</script>

<template>
  <div :class="['flex items-baseline justify-between gap-3', props.class]">
    <AppMonoLabel :as="props.as" :size="props.size">
      <slot>{{ props.title }}</slot>
    </AppMonoLabel>

    <!-- "View all" link, filter control, or a small UButton -->
    <div v-if="$slots.actions" class="flex shrink-0 items-center gap-1">
      <slot name="actions" />
    </div>
  </div>
</template>
