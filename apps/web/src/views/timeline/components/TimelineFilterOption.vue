<script setup lang="ts">
/**
 * One selectable filter option, built to the ledger's row skeleton: a fixed
 * leading column, a flexible label, and a right-aligned tabular count. The
 * vehicle popover and the drawer both render these, so a vehicle reads the same
 * whichever surface you reach it through.
 *
 * The whole row is one `button[aria-pressed]` rather than a row wrapped around
 * a checkbox. That is the hit area a filter you tap repeatedly deserves, and it
 * is the only version that is genuinely operable — the checkbox this replaces
 * was the sole focusable thing in a row whose target it did not cover.
 *
 * State is carried the way the ledger carries it, in tick and tone rather than
 * in a control, which leaves `hover:bg-accented` free to mean only "you are
 * pointing at this", exactly as it does on a TimelineRow.
 */
import Icon from "@/components/icons/Icon.vue";
import type { FilterOption } from "../composables/useTimelineFilters.ts";

defineProps<{ option: FilterOption }>();
</script>

<template>
  <li class="row-divider-inset">
    <button
      type="button"
      :aria-pressed="option.isActive"
      class="hover:bg-accented focus-visible:ring-primary flex w-full cursor-pointer items-center gap-3 px-(--row-px) py-2.5 text-left transition-colors outline-none select-none focus-visible:ring-2 focus-visible:ring-inset"
      @click="option.onSelect()"
    >
      <span class="text-primary flex w-4 shrink-0 justify-center" aria-hidden="true">
        <Icon v-if="option.isActive" name="check" size="sm" />
      </span>

      <!-- A vehicle avatar, where the caller has one. -->
      <slot name="leading" />

      <span
        class="min-w-0 flex-1 truncate text-sm"
        :class="option.isActive ? 'text-highlighted font-medium' : 'text-toned'"
      >
        {{ option.label }}
      </span>

      <!-- Mirrors TimelineRow's numeric columns — tabular, right-aligned, 13px. -->
      <span
        class="mono-data w-10 shrink-0 text-right text-[13px]"
        :class="option.isActive ? 'text-primary' : 'text-dimmed'"
      >
        <template v-if="option.count !== undefined">{{ option.count }}</template>
        <span v-else class="text-dimmed" aria-hidden="true">—</span>
      </span>
    </button>
  </li>
</template>
