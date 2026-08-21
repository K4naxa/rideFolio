<script setup lang="ts">
import { computed, ref, type Ref, useTemplateRef, watch } from "vue";
import {
  DateFormatter,
  type DateValue,
  fromDate,
  getLocalTimeZone,
  toCalendarDate,
  today,
  toTime,
} from "@internationalized/date";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { toDate } from "reka-ui/date";
import type { TimeValue } from "reka-ui";
import { useSwipe } from "@vueuse/core";
import { AppIcons } from "@/assets/AppIcons.ts";

const isMobile = useIsMobile();
const modelValue = defineModel<Date | undefined>();
const props = withDefaults(
  defineProps<{
    placeholder?: string;
    disableFuture?: boolean;
    preventDeselect?: boolean;
    yearControls?: boolean;
    monthControls?: boolean;
    disabled?: boolean;
    size?: "sm" | "md" | "lg" | "xl";
  }>(),
  {
    disableFuture: false,
    disabled: false,
    placeholder: "Pick a date",
    size: "xl",
    yearControls: false,
    monthControls: true,
  },
);

const df = computed(
  () =>
    new DateFormatter(navigator.language, {
      timeStyle: "short",
      dateStyle: "short",
    }),
);

const formattedDate = computed(() => {
  return df.value.format(modelValue.value || new Date());
});

const selectedDate = computed({
  get: () =>
    modelValue.value
      ? toCalendarDate(fromDate(new Date(modelValue.value), getLocalTimeZone()))
      : undefined,
  set: (val: DateValue | undefined) => {
    if (!val) {
      modelValue.value = undefined;
      return;
    }
    const next = toDate(val);
    if (modelValue.value) {
      next.setHours(modelValue.value.getHours(), modelValue.value.getMinutes(), 0, 0);
    }
    modelValue.value = next;
  },
});

const selectedTime = computed({
  get: () =>
    modelValue.value ? toTime(fromDate(new Date(modelValue.value), getLocalTimeZone())) : undefined,
  set: (val: TimeValue | undefined) => {
    if (!val) return;
    const newDate = new Date(modelValue.value || new Date());
    newDate.setHours(val.hour, val.minute, 0, 0);
    modelValue.value = newDate;
  },
});

const maxValue = computed<DateValue | undefined>(() =>
  props.disableFuture ? toCalendarDate(fromDate(new Date(), getLocalTimeZone())) : undefined,
);

// Backing state for the displayed month/year. The computed wrapper below is the public surface.
const visiblePageState = ref<DateValue>(
  modelValue.value
    ? toCalendarDate(fromDate(new Date(modelValue.value), getLocalTimeZone()))
    : today(getLocalTimeZone()),
) as Ref<DateValue>;

// Visible month/year of the calendar. Setter clamps within bounds so swipe (or any future
// programmatic navigation) cannot page past the allowed range — matching the arrow controls.
const visiblePage = computed<DateValue>({
  get: () => visiblePageState.value,
  set: (val) => {
    const max = maxValue.value;
    if (max && (val.year > max.year || (val.year === max.year && val.month > max.month))) return;
    visiblePageState.value = val;
  },
});

// Keep the visible page in sync if the selected value changes externally.
watch(
  () => modelValue.value,
  (val) => {
    if (val) visiblePageState.value = toCalendarDate(fromDate(new Date(val), getLocalTimeZone()));
  },
);

// Swipe controls — move the visible page by one month (clamped via the computed setter).
const swipeAreaEl = useTemplateRef<HTMLElement>("swipeAreaEl");

useSwipe(swipeAreaEl, {
  threshold: 40,
  onSwipeEnd: (_event, direction) => {
    if (direction === "left") {
      visiblePage.value = visiblePage.value.add({ months: 1 });
    } else if (direction === "right") {
      visiblePage.value = visiblePage.value.subtract({ months: 1 });
    }
  },
});
</script>

<template>
  <UPopover
    v-if="!isMobile"
    :ui="{
      content: 'p-3 flex flex-col gap-2',
    }"
  >
    <UButton
      variant="ghost"
      color="neutral"
      :trailing-icon="AppIcons.chevronDown"
      :label="formattedDate ?? props.placeholder"
      :size="props.size"
      class="font-normal [&_svg]:size-5 border bg-input"
    >
      <template #trailing>
        <UIcon :name="AppIcons.chevronDown" class="text-muted ml-auto size-5" />
      </template>
    </UButton>
    <template #content>
      <UCalendar
        v-model="selectedDate"
        v-model:placeholder="visiblePage"
        :year-controls="props.yearControls"
        :month-controls="props.monthControls"
        :prevent-deselect="props.preventDeselect"
        :max-value="maxValue"
      />
      <UInputTime
        v-model="selectedTime"
        :hourCycle="24"
        :icon="AppIcons.clock"
        class="w-full"
        size="lg"
      />
    </template>
  </UPopover>

  <UDrawer v-else title="Select Date" :ui="{ body: ' flex flex-col gap-5' }" handleOnly nested>
    <UButton
      variant="ghost"
      color="neutral"
      :trailing-icon="AppIcons.chevronDown"
      :label="formattedDate ?? props.placeholder"
      :size="props.size"
      class="font-normal [&_svg]:size-5 border bg-input"
    >
      <template #trailing>
        <UIcon :name="AppIcons.chevronDown" class="text-muted ml-auto size-6" />
      </template>
    </UButton>

    <template #body>
      <div ref="swipeAreaEl" class="touch-pan-y">
        <UCalendar
          v-model="selectedDate"
          v-model:placeholder="visiblePage"
          :prevent-deselect="props.preventDeselect"
          :year-controls="props.yearControls"
          :month-controls="props.monthControls"
          :max-value="maxValue"
          size="lg"
        />
      </div>
      <UInputTime
        v-model="selectedTime"
        :hour-cycle="24"
        :icon="AppIcons.clock"
        class="w-full"
        size="xl"
      />
    </template>
  </UDrawer>
</template>

<style scoped></style>
