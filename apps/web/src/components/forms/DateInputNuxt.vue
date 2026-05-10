<script setup lang="ts">
import { shallowRef, useTemplateRef, watch } from "vue";
import { type CalendarDate, fromDate, getLocalTimeZone, toCalendarDate } from "@internationalized/date";
import { AppIcons } from "@/assets/AppIcons.ts";

const value = defineModel<Date | null | undefined>({ required: true });
const inputDate = useTemplateRef("inputDate");

const toCalendar = (d: Date | null | undefined): CalendarDate | null =>
  d instanceof Date && !isNaN(d.getTime()) ? toCalendarDate(fromDate(d, getLocalTimeZone())) : null;

const modelValue = shallowRef<CalendarDate | null>(toCalendar(value.value));

// parent → child
watch(value, (v) => {
  const next = toCalendar(v);
  if (next?.toString() !== modelValue.value?.toString()) {
    modelValue.value = next;
  }
});

// child → parent
watch(modelValue, (cd) => {
  value.value = cd ? cd.toDate(getLocalTimeZone()) : null;
});
</script>

<template>
  <UInputDate ref="inputDate" v-model="modelValue" class="w-full">
    <template #trailing>
      <UPopover :reference="inputDate?.inputsRef[3]?.$el">
        <UButton
          color="neutral"
          variant="link"
          size="sm"
          :icon="AppIcons.calendar"
          aria-label="Select a date"
          :portal="false"
          class="px-0 [&_svg]:size-5"
        />

        <template #content>
          <UCalendar v-model="modelValue" class="p-2" />
        </template>
      </UPopover>
    </template>
  </UInputDate>
</template>
