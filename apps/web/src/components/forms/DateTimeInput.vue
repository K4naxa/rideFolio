<script setup lang="ts">
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import DrawerHeader from "../ui/drawer/DrawerHeader.vue";
import DrawerContent from "../ui/drawer/DrawerContent.vue";
import Drawer from "../ui/drawer/Drawer.vue";
import { Button } from "@/components/ui/button";
import { CalendarIcon } from "@lucide/vue";
import DrawerDescription from "../ui/drawer/DrawerDescription.vue";
import DrawerTitle from "../ui/drawer/DrawerTitle.vue";
import DrawerFooter from "../ui/drawer/DrawerFooter.vue";
import DrawerTrigger from "../ui/drawer/DrawerTrigger.vue";
import DrawerClose from "../ui/drawer/DrawerClose.vue";
import { Calendar } from "@/components/ui/calendar";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { computed, type Ref, ref, watch } from "vue";
import { Input } from "@/components/ui/input";
import {
  DateFormatter,
  type DateValue,
  fromDate,
  getLocalTimeZone,
  toCalendarDate,
  today,
} from "@internationalized/date";

const isMobile = useIsMobile();
const model = defineModel<Date | undefined>({ required: true });
const open = ref(false);

const props = withDefaults(
  defineProps<{
    label?: string;
    placeholder?: string;

    disableFuture?: boolean;
    preventDeselect?: boolean;

    errorMessage?: string | null;
    disabled?: boolean;
  }>(),
  {
    disableFuture: false,
    disabled: false,
  },
);

const emit = defineEmits<{
  (e: "update:modelValue", value: Date | undefined): void;
  (e: "change", value: Date | undefined): void;
}>();

const df = computed(
  () =>
    new DateFormatter(navigator.language, {
      timeStyle: "short",
      dateStyle: "short",
    }),
);

const formattedDate = computed(() => {
  return df.value.format(model.value || new Date());
});

function handleDateSelect(val: DateValue | undefined) {
  selectedDate.value = val;

  const newDate = val ? val.toDate(getLocalTimeZone()) : undefined;

  if (newDate) {
    const current = model.value || new Date();
    newDate.setHours(current.getHours());
    newDate.setMinutes(current.getMinutes());
  }

  emit("update:modelValue", newDate);
  emit("change", newDate);
}

// Input time requires the time in HH:MM format, so we convert from the value on the fly
const timeString = computed({
  get() {
    if (!model.value) return "";
    const h = model.value.getHours().toString().padStart(2, "0");
    const m = model.value.getMinutes().toString().padStart(2, "0");
    return `${h}:${m}`;
  },
  set(val: string) {
    if (!val) return;
    const [h, m] = val.split(":").map(Number);
    const date = new Date(model.value || new Date());

    date.setHours(h);
    date.setMinutes(m);
    date.setSeconds(0);

    model.value = new Date(date); // new Date() to trigger reactivity
  },
});

const selectedDate = ref(
  model.value ? toCalendarDate(fromDate(new Date(model.value), getLocalTimeZone())) : undefined,
) as Ref<DateValue | undefined>;

watch(
  () => model.value,
  (newVal) => {
    selectedDate.value = newVal ? toCalendarDate(fromDate(new Date(newVal), getLocalTimeZone())) : undefined;
  },
);
</script>

<template>
  <div class="">
    <Label v-if="label" class="group-aria-invalid:text-destructive mb-1 ml-1 font-medium">{{ label }}</Label>

    <Popover v-if="!isMobile" v-model:open="open" key="DateInput">
      <PopoverTrigger as-child>
        <button :disabled="props.disabled" class="inputField items-center gap-2">
          <CalendarIcon :class="['mr-2 h-4 w-4', modelValue ? '' : 'stroke-muted-foreground']" />
          <span v-if="modelValue">{{ formattedDate }}</span>
          <span v-else class="text-muted-foreground">{{ placeholder || "Pick a date" }}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent class="flex w-auto flex-col gap-4 p-3" key="DateInputContent">
        <Calendar
          v-model="selectedDate"
          :prevent-deselect="props.preventDeselect"
          layout="month-and-year"
          @update:model-value="handleDateSelect"
          initial-focus
          :max-value="disableFuture ? today(getLocalTimeZone()) : undefined"
        />

        <Input type="time" v-model="timeString" label="Time" class="w-full" />
      </PopoverContent>
    </Popover>

    <Drawer v-else v-model:open="open" title="Select Date" key="DateInputDrawer">
      <DrawerTrigger as-child>
        <button :disabled="props.disabled" class="inputField items-center gap-2">
          <CalendarIcon :class="['mr-2 h-4 w-4', modelValue ? '' : 'stroke-muted-foreground']" />
          <span v-if="modelValue">{{ formattedDate }}</span>
          <span v-else class="text-muted-foreground">{{ placeholder || "Pick a date" }}</span>
        </button>
      </DrawerTrigger>
      <DrawerContent dismissFromPill>
        <DrawerHeader>
          <DrawerTitle>Select Date</DrawerTitle>
          <DrawerDescription>Choose a date from the calendar below</DrawerDescription>
        </DrawerHeader>
        <div class="flex flex-col gap-4 px-3.5 pb-8">
          <Calendar
            v-model="selectedDate"
            @update:model-value="handleDateSelect"
            initial-focus
            :max-value="disableFuture ? today(getLocalTimeZone()) : undefined"
          />

          <!--          Time input-->
          <Input type="time" v-model="timeString" label="Time" class="w-full" />
        </div>
        <DrawerFooter class="pt-2">
          <DrawerClose as-child> <Button variant="outline">Close</Button> </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>

    <!-- Validation error -->
    <p v-if="errorMessage" class="mt-1 text-xs text-red-500">
      {{ errorMessage }}
    </p>
  </div>
</template>

<style scoped></style>
