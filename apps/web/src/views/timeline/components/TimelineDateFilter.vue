<script setup lang="ts">
/**
 * The date-range panel, shared by the bar's date popover and the mobile drawer.
 *
 * Presets and a range calendar are both always on screen, the way Stripe and
 * Google Analytics lay out a range picker: a preset is one tap, a custom range
 * is two taps on the calendar, and the calendar shows what a preset means.
 * Nothing appears or disappears as you switch, so the panel keeps one size —
 * the old "Custom" tab grew two date fields and resized the popover under the
 * pointer. `fixed-weeks` holds the grid at six rows for the same reason.
 *
 * `stacked` is the sheet layout: presets as a segmented row above the calendar
 * rather than a list beside it, which a phone is too narrow for.
 */
import { computed, shallowRef, watch } from "vue";
import { fromDate, getLocalTimeZone, today, toCalendarDate, type DateValue } from "@internationalized/date";
import type { DateRange } from "reka-ui";
import { toDate } from "reka-ui/date";
import Icon from "@/components/icons/Icon.vue";
import AppSegmented from "@/components/app/AppSegmented.vue";
import { FORMAT_LOCALE } from "@/lib/utils/date.ts";
import { useTimelineFilters } from "../composables/useTimelineFilters.ts";
import { useTimelineDateRange } from "../composables/useTimelineDateRange.ts";

defineProps<{ stacked?: boolean }>();

const { filters } = useTimelineFilters();
const { activePreset, setRange, detail, PRESETS, PRESET_ITEMS } = useTimelineDateRange();

const tz = getLocalTimeZone();
const maxValue = today(tz);
const toDay = (d: Date | string) => toCalendarDate(fromDate(new Date(d), tz));

/**
 * The first click of a range has nowhere to go yet — a start with no end would
 * filter "since then" and redraw the calendar mid-pick — so it is held here
 * until the second click completes it.
 */
const draft = shallowRef<DateRange | null>(null);

/** An open end is drawn up to today, so a preset reads as the span it covers. */
const range = computed<DateRange | undefined>({
  get() {
    if (draft.value) return draft.value;
    const { startDate, endDate } = filters.value;
    if (!startDate && !endDate) return undefined;
    return {
      start: startDate ? toDay(startDate) : undefined,
      end: endDate ? toDay(endDate) : maxValue,
    };
  },
  set(value: DateRange | undefined) {
    if (value?.start && value.end) {
      draft.value = null;
      setRange(toDate(value.start), toDate(value.end));
    } else {
      draft.value = value ?? null;
    }
  },
});

/**
 * The calendar jumps to a range's start on its own, which for "This year" means
 * January. Pin the view to the end instead — the recent side is the one people
 * came to look at.
 */
const viewMonth = shallowRef<DateValue>(maxValue);
watch(
  () => [filters.value.startDate, filters.value.endDate],
  () => {
    draft.value = null;
    const end = filters.value.endDate;
    viewMonth.value = end ? toDay(end) : maxValue;
  },
  { flush: "post" },
);
</script>

<template>
  <div :class="stacked ? 'flex flex-col gap-4' : 'flex'">
    <AppSegmented v-if="stacked" v-model="activePreset" :items="PRESET_ITEMS" grow />

    <ul v-else class="border-default flex w-40 shrink-0 flex-col gap-0.5 border-r p-1.5">
      <li v-for="preset in PRESETS" :key="preset.id">
        <button
          type="button"
          :aria-pressed="activePreset === preset.id"
          class="hover:bg-accented focus-visible:ring-primary flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-left text-sm transition-colors outline-none focus-visible:ring-2"
          :class="activePreset === preset.id ? 'text-highlighted font-medium' : 'text-toned'"
          @click="activePreset = preset.id"
        >
          <span class="text-primary flex w-4 shrink-0 justify-center" aria-hidden="true">
            <Icon v-if="activePreset === preset.id" name="check" size="sm" />
          </span>
          {{ preset.summary }}
        </button>
      </li>
    </ul>

    <div class="flex flex-col gap-3" :class="stacked ? '' : 'p-3'">
      <!--
        Soft fill for the days inside the range, solid only at its two ends — a
        month of solid amber discs drowns the dates it is meant to point at.
      -->
      <UCalendar
        v-model="range"
        v-model:placeholder="viewMonth"
        range
        fixed-weeks
        variant="soft"
        :ui="{
          cellTrigger:
            'data-selection-start:bg-primary! data-selection-start:text-inverted! data-selection-end:bg-primary! data-selection-end:text-inverted!',
        }"
        :year-controls="false"
        :max-value="maxValue"
        :locale="FORMAT_LOCALE"
        :size="stacked ? 'lg' : 'md'"
        :class="stacked ? 'w-full' : ''"
      />
      <AppMonoLabel class="text-center">{{ detail }}</AppMonoLabel>
    </div>
  </div>
</template>
