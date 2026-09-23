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
 *  - List entries you can open. This row is a *fact about a thing*, laid out
 *    label-left/value-right; an entry you can tap through to is a *thing*, and
 *    wants its own leading/trailing structure — write it as a `row-divider`
 *    button inside a `padding="none"` AppCard.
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
    unit?: string;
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
    orientation?: "horizontal" | "vertical";
  }>(),
  { mono: false, divider: true, orientation: "horizontal" },
);
</script>

<template>
  <div
    :class="
      cn(
        'flex items-baseline justify-between gap-4 py-2.5',
        props.orientation === 'vertical' && 'flex-col items-start gap-0.5',
        props.divider && 'row-divider',
        props.class,
      )
    "
  >
    <AppMonoLabel class="shrink-0">
      <slot name="label">{{ props.label }}</slot>
    </AppMonoLabel>

    <div
      :class="
        cn(
          'min-w-0 text-right text-sm',
          props.orientation === 'vertical' && 'text-left',
          props.mono ? 'mono-data' : 'text-highlighted',
          !props.value && 'text-dimmed',
        )
      "
    >
      <slot>{{ props.value ?? "—" }}</slot>
      <span v-if="props.unit" class="text-muted ml-2">{{ props.unit }}</span>
    </div>
  </div>
</template>
