<script setup lang="ts">
/**
 * The list panel every option-style filter uses — vehicles, the sort, a file
 * type — so they all read the same in a popover and in the sheet.
 *
 * Each row is built to the ledger's skeleton: a fixed tick column, an optional
 * leading visual (`#leading`, e.g. a vehicle avatar), a flexible label and a
 * right-aligned tabular count. The whole row is one `button[aria-pressed]`, the
 * hit area a filter you tap repeatedly deserves, and state is carried by tick
 * and tone so `hover:bg-accented` keeps meaning only "you are pointing at this".
 *
 * The count column is drawn only for options that carry a `count` key; an
 * undefined count reads as an em dash ("not counted yet"), never a false zero.
 * Row padding comes from `--row-px`, which the popover and the sheet each set.
 */
import { AppIcons } from "@/assets/AppIcons.ts";
import type { FilterOption } from "./toolbarSurface.ts";

defineProps<{ options: FilterOption[] }>();
defineSlots<{ leading?: (props: { option: FilterOption }) => unknown }>();
/** After the option's own handler — a single-choice panel closes its popover on it. */
const emit = defineEmits<{ select: [FilterOption] }>();

function pick(option: FilterOption) {
  option.onSelect();
  emit("select", option);
}
</script>

<template>
  <ul>
    <li v-for="option in options" :key="option.id" class="row-divider-inset">
      <button
        type="button"
        :aria-pressed="option.isActive"
        class="flex w-full cursor-pointer items-center gap-3 px-(--row-px) py-2.5 text-left transition-colors outline-none select-none hover:bg-accented focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
        @click="pick(option)"
      >
        <span class="flex w-4 shrink-0 justify-center text-primary" aria-hidden="true">
          <component :is="AppIcons.check" v-if="option.isActive" class="size-4" />
        </span>

        <slot name="leading" :option="option" />

        <span
          class="min-w-0 flex-1 truncate text-sm"
          :class="option.isActive ? 'font-medium text-highlighted' : 'text-toned'"
        >
          {{ option.label }}
        </span>

        <span
          v-if="'count' in option"
          class="w-10 shrink-0 text-right mono-data text-[13px]"
          :class="option.isActive ? 'text-primary' : 'text-dimmed'"
        >
          <template v-if="option.count !== undefined">{{ option.count }}</template>
          <span v-else aria-hidden="true">—</span>
        </span>
      </button>
    </li>
  </ul>
</template>
