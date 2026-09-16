<script setup lang="ts">
import { FORMAT_LOCALE } from "@/lib/utils/date";
import { fromDate, getLocalTimeZone, toCalendarDate, type DateValue } from "@internationalized/date";
import { toDate } from "reka-ui/date";
import { computed } from "vue";

const modelValue = defineModel<Date | undefined>();

const props = withDefaults(
  defineProps<{
    placeholder?: string;
    disableFuture?: boolean;
    disablePast?: boolean;
    preventDeselect?: boolean;
    disabled?: boolean;
  }>(),
  {
    disableFuture: false,
    disablePast: false,
    disabled: false,
    placeholder: "Pick a date",
    monthControls: true,
  },
);

const selectedDate = computed({
  get: () => (modelValue.value ? toCalendarDate(fromDate(new Date(modelValue.value), getLocalTimeZone())) : undefined),
  set: (val: DateValue | undefined) => {
    if (!val) modelValue.value = undefined;
    else {
      const newValue = toDate(val);
      // Preserve the time from the previous value if it exists
      if (modelValue.value) newValue.setHours(modelValue.value.getHours(), modelValue.value.getMinutes(), 0, 0);
      modelValue.value = newValue;
    }
  },
});

// Compute the maximum selectable date based on the disableFuture prop
const maxValue = computed<DateValue | undefined>(() =>
  props.disableFuture ? toCalendarDate(fromDate(new Date(), getLocalTimeZone())) : undefined,
);

const minValue = computed<DateValue | undefined>(() =>
  props.disablePast ? toCalendarDate(fromDate(new Date(), getLocalTimeZone())) : undefined,
);

const emit = defineEmits<{
  (e: "selected"): void;
}>();
</script>

<template>
  <UCalendar
    v-model="selectedDate"
    size="lg"
    :min-value="minValue"
    :max-value="maxValue"
    :locale="FORMAT_LOCALE"
    @update:model-value="emit('selected')"
    class="p-2"
  />
</template>
