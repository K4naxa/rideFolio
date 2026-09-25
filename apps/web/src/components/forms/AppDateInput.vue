<script setup lang="ts">
import { computed, useTemplateRef } from "vue";
import { fromDate, getLocalTimeZone, toCalendarDate, type DateValue } from "@internationalized/date";
import { toDate } from "reka-ui/date";
import { FORMAT_LOCALE } from "@/lib/utils/date";
import { useIsMobile } from "@/lib/composables/useMediaQuery";
import { AppIcons } from "@/assets/AppIcons";

const isMobile = useIsMobile();
const modelValue = defineModel<Date | undefined>();
const props = withDefaults(
  defineProps<{
    placeholder?: string;
    disableFuture?: boolean;
    preventDeselect?: boolean;
    disabled?: boolean;
  }>(),
  {
    disableFuture: false,
    disabled: false,
    placeholder: "Pick a date",
    monthControls: true,
  },
);

const inputDate = useTemplateRef("inputDate");

const selectedDate = computed({
  get: () => (modelValue.value ? toCalendarDate(fromDate(new Date(modelValue.value), getLocalTimeZone())) : undefined),
  set: (val: DateValue | undefined) => {
    if (!val) modelValue.value = undefined;
    else {
      const newValue = toDate(val);
      // Preserve the time from the previous value if it exists. Edit forms seed the model straight
      // from API JSON, so despite the Date type it can be an ISO string here — wrap it like the getter does.
      if (modelValue.value) {
        const previous = new Date(modelValue.value);
        newValue.setHours(previous.getHours(), previous.getMinutes(), 0, 0);
      }
      modelValue.value = newValue;
    }
  },
});

// Compute the maximum selectable date based on the disableFuture prop
const maxValue = computed<DateValue | undefined>(() =>
  props.disableFuture ? toCalendarDate(fromDate(new Date(), getLocalTimeZone())) : undefined,
);
</script>

<template>
  <UDrawer v-if="isMobile" title="Select a date" handle-only>
    <button type="button" :disabled="props.disabled">
      <UInputDate
        readonly
        class="w-full"
        v-model="selectedDate"
        disabled
        :locale="FORMAT_LOCALE"
        :trailing-icon="AppIcons.calendar"
      />
    </button>
    <template #body>
      <Transition name="fade" mode="out-in">
        <UCalendar v-model="selectedDate" size="lg" :max-value="maxValue" :locale="FORMAT_LOCALE" class="p-2" />
      </Transition>
    </template>
  </UDrawer>

  <UInputDate
    v-else
    ref="inputDate"
    :disabled="props.disabled"
    :max-value="maxValue"
    v-model="selectedDate"
    :locale="FORMAT_LOCALE"
    class="w-full"
  >
    <template #trailing>
      <UPopover :reference="inputDate?.inputsRef[4]?.$el">
        <UButton
          :disabled="props.disabled"
          tabindex="-1"
          color="neutral"
          variant="link"
          icon="i-lucide-calendar"
          aria-label="Select a date"
          class="px-0 cursor-pointer"
        />

        <template #content>
          <UCalendar v-model="selectedDate" :max-value="maxValue" :locale="FORMAT_LOCALE" class="p-2" />
        </template>
      </UPopover>
    </template>
  </UInputDate>
</template>
