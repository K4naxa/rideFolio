<script setup lang="ts">
import { AppIcons } from "@/assets/AppIcons";
import { useIsMobile } from "@/lib/composables/useMediaQuery";
import { FORMAT_LOCALE } from "@/lib/utils/date";
import { fromDate, getLocalTimeZone, toTime } from "@internationalized/date";
import type { TimeValue } from "reka-ui";
import { computed } from "vue";

const isMobile = useIsMobile();
const modelValue = defineModel<Date | undefined>();

const props = withDefaults(
  defineProps<{
    disabled?: boolean;
  }>(),
  {
    disabled: false,
  },
);

const selectedTime = computed({
  get: () => (modelValue.value ? toTime(fromDate(new Date(modelValue.value), getLocalTimeZone())) : undefined),
  set: (val) => {
    if (!val) modelValue.value = undefined;
    else {
      const newValue = new Date(modelValue.value || Date.now());
      newValue.setHours(val.hour, val.minute, 0, 0);
      modelValue.value = newValue;
    }
  },
});

// Native <input type="time"> reads/writes a plain "HH:mm" string, unlike UInputTime's TimeValue —
// this proxy exists so the hidden input (used only to open the OS picker on mobile) can v-model
// against the same underlying modelValue.
const nativeTime = computed({
  get: () => {
    if (!modelValue.value) return "";
    const d = new Date(modelValue.value);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  },
  set: (val: string) => {
    if (!val) {
      modelValue.value = undefined;
      return;
    }
    const [hours, minutes] = val.split(":").map(Number);
    const newValue = new Date(modelValue.value || Date.now());
    newValue.setHours(hours, minutes, 0, 0);
    modelValue.value = newValue;
  },
});

const maxValue = computed<TimeValue | undefined>(() => toTime(fromDate(new Date(), getLocalTimeZone())));
</script>
<template>
  <div class="relative w-full">
    <UInputTime
      v-model="selectedTime"
      :readonly="isMobile"
      class="w-full"
      :disabled="props.disabled"
      :locale="FORMAT_LOCALE"
      :trailing-icon="AppIcons.clock"
      :max-value="maxValue"
    />
    <input
      v-if="isMobile"
      v-model="nativeTime"
      type="time"
      :disabled="props.disabled"
      class="absolute inset-0 h-full w-full cursor-pointer appearance-none text-base opacity-0"
    />
  </div>
</template>
