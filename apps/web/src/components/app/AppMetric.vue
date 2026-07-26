<script setup lang="ts">
/**
 * AppMetric — a single headline number.
 *
 * WHAT IT IS
 * The design's stat treatment: a large IBM Plex Mono numeral, a small dimmed
 * unit riding next to it, and a mono micro label underneath. Numbers are set
 * `tabular-nums` so a column of metrics stays aligned as values change.
 *
 * USE IT FOR
 *  - Dashboard and vehicle-overview stats — total cost, average consumption,
 *    distance since service, open todos
 *  - The emphasised value in a summary card
 *
 * DO NOT USE IT FOR
 *  - Values inside a detail list — that is AppDetailRow, which keeps the label
 *    and value on one line. AppMetric is deliberately large and vertical; a
 *    stack of them reads as a dashboard, not as a record.
 *  - Text. If the "value" is a word rather than a quantity, a UBadge or plain
 *    text is more honest than mono numerals.
 *
 * FORMATTING
 * This component does not format anything — pass an already-formatted string.
 * Use `formatNumber` from `@/lib/utils.ts` so the user's locale decides the
 * decimal and thousands separators.
 */
import { type HTMLAttributes } from "vue";
import { cn } from "@/lib/utils.ts";

type Size = "sm" | "md" | "lg";
type Tone = "highlighted" | "primary" | "success" | "error";

const props = withDefaults(
  defineProps<{
    /** Pre-formatted. Pass "—" (not 0) when the value is genuinely unknown. */
    value: string | number;
    /** Unit suffix — "km", "l/100km", "€". Rendered small and dimmed. */
    unit?: string;
    /** Mono caption underneath. Omit when a nearby heading already says it. */
    label?: string;
    size?: Size;
    /** Colour the numeral. Use sparingly — the design is near-monochrome. */
    tone?: Tone;
    align?: "start" | "center" | "end";
    class?: HTMLAttributes["class"];
  }>(),
  { size: "md", tone: "highlighted", align: "start" },
);

const VALUE_SIZE: Record<Size, string> = {
  sm: "text-lg",
  md: "text-2xl",
  lg: "text-3xl",
};

const UNIT_SIZE: Record<Size, string> = {
  sm: "text-2xs",
  md: "text-xs",
  lg: "text-sm",
};

const TONE: Record<Tone, string> = {
  highlighted: "text-highlighted",
  primary: "text-primary",
  success: "text-success",
  error: "text-error",
};

const ALIGN = {
  start: "items-start text-left",
  center: "items-center text-center",
  end: "items-end text-right",
} as const;
</script>

<template>
  <div :class="cn('flex flex-col gap-1', ALIGN[props.align], props.class)">
    <p class="flex items-baseline gap-1">
      <span
        :class="
          cn('font-mono font-medium tabular-nums', VALUE_SIZE[props.size], TONE[props.tone])
        "
      >
        {{ props.value }}
      </span>
      <span v-if="props.unit" :class="cn('text-dimmed font-mono', UNIT_SIZE[props.size])">
        {{ props.unit }}
      </span>
    </p>

    <AppMonoLabel v-if="props.label || $slots.label">
      <slot name="label">{{ props.label }}</slot>
    </AppMonoLabel>
  </div>
</template>
