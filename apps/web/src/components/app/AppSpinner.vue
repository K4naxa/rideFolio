<script setup lang="ts">
/**
 * AppSpinner — the one loading indicator.
 *
 * WHAT IT IS
 * Nuxt UI v4 ships no spinner primitive, so this fills the gap. It replaces
 * the shadcn `components/ui/spinner`, which 15 files import today.
 *
 * USE IT FOR
 *  - Inline "this is working" feedback: inside a button, next to a label, in
 *    a small panel that is refetching
 *
 * PREFER USkeleton INSTEAD WHEN
 * You are loading content whose shape you already know — a list, a card, a
 * table. A skeleton keeps the layout stable and tells the user what is coming;
 * a spinner in the middle of an empty page tells them nothing and causes a
 * layout jump when the real content lands.
 *
 * ACCESSIBILITY
 * Announces itself as `role="status"` with a default "Loading" label. Pass a
 * more specific `label` when several things load at once, so a screen-reader
 * user can tell which one is which. Set `label=""` when an adjacent element
 * already announces the loading state — UButton's `loading` prop does this,
 * so a spinner inside one should be silent.
 */
import { type HTMLAttributes } from "vue";
import { cn } from "@/lib/utils.ts";

type Size = "xs" | "sm" | "md" | "lg";

const props = withDefaults(
  defineProps<{
    size?: Size;
    /** Screen-reader text. Empty string opts out when a parent announces. */
    label?: string;
    class?: HTMLAttributes["class"];
  }>(),
  { size: "sm", label: "Loading" },
);

const SIZE: Record<Size, string> = {
  xs: "size-3",
  sm: "size-4",
  md: "size-5",
  lg: "size-6",
};
</script>

<template>
  <UIcon
    name="i-lucide-loader-circle"
    :role="props.label ? 'status' : undefined"
    :aria-label="props.label || undefined"
    :aria-hidden="props.label ? undefined : true"
    :class="cn('animate-spin', SIZE[props.size], props.class)"
  />
</template>
