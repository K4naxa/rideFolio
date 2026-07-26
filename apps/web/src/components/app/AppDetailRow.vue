<script setup lang="ts">
/**
 * AppDetailRow — one label/value fact inside a detail panel.
 *
 * WHAT IT IS
 * The design's 66-use pattern: label on the left, value on the right, aligned
 * on the text baseline so a large mono number still sits level with its small
 * label, separated from the row above by a hairline divider.
 *
 * USE IT FOR
 *  - Activity and vehicle detail panels — odometer, cost, date, fuel amount
 *  - Any read-only "key: value" list inside a card
 *
 * DO NOT USE IT FOR
 *  - List entries you can open — that is AppListRow. AppDetailRow has no
 *    surface of its own and is meant to sit inside AppCard or UCard.
 *  - Editable fields. Use UFormField, which already renders its label in the
 *    same mono treatment.
 *
 * LAYOUT NOTE
 * The divider is a top border, so a run of these produces one line *between*
 * every pair and none above the first — set `divider={false}` on the first row
 * if the group already sits under a heading with its own rule.
 */
import { type HTMLAttributes } from "vue";
import { cn } from "@/lib/utils.ts";

const props = withDefaults(
  defineProps<{
    /** Left-hand caption. Omit and use the `label` slot for richer content. */
    label?: string;
    /**
     * Right-hand value. Omit and use the default slot when the value needs
     * markup — a UBadge, a unit suffix, a link.
     */
    value?: string | number | null;
    /** Renders the value in tabular mono. On for numbers, off for prose. */
    mono?: boolean;
    /** Top hairline. Turn off for the first row in a group. */
    divider?: boolean;
    class?: HTMLAttributes["class"];
  }>(),
  { mono: false, divider: true },
);
</script>

<template>
  <div
    :class="
      cn('flex items-baseline justify-between gap-4 py-2.5', props.divider && 'row-divider', props.class)
    "
  >
    <AppMonoLabel class="shrink-0">
      <slot name="label">{{ props.label }}</slot>
    </AppMonoLabel>

    <div :class="cn('min-w-0 text-right text-sm', props.mono ? 'mono-data' : 'text-highlighted')">
      <slot>{{ props.value ?? "—" }}</slot>
    </div>
  </div>
</template>
