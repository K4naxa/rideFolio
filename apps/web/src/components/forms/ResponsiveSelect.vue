<script setup lang="ts" generic="T extends Record<string, any>">
import Icon from "@/components/icons/Icon.vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery";
import { computed, type HTMLAttributes, ref } from "vue";
import Label from "../ui/label/Label.vue";
import { cn } from "@/lib/utils.ts";

type ModelValue<T> = T | T[keyof T] | undefined;
const modelValue = defineModel<ModelValue<T>>();

interface Props {
  items: T[];
  labelKey?: keyof T;
  valueKey?: keyof T;
  iconKey?: keyof T; // optional — preserves current icon support without baking it into the type
  symbolKey?: keyof T; // optional — same for symbol

  placeholder?: string;
  title?: string;
  label?: string;
  description?: string;
  disabled?: boolean;
  triggerClass?: HTMLAttributes["class"];
  contentClass?: HTMLAttributes["class"];
  variant?: "outline" | "ghost" | "soft" | "subtle" | undefined;
  color?: "primary" | "secondary" | "neutral" | "info" | "success" | "warning" | "error";
  loading?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  labelKey: "label",
  iconKey: "icon",
  symbolKey: "symbol",

  placeholder: "Select an option",
  title: "Select Option",
  description: "",
  disabled: false,
  inputStyle: false,
  variant: "outline",
  color: "neutral",
});

const emit = defineEmits<{
  select: [ModelValue<T>];
}>();

const isMobile = useIsMobile();
const isOpen = ref(false);

const valueKeyStr = computed(() => props.valueKey as string | undefined);
const labelKeyStr = computed(() => props.labelKey as string | undefined);

function handleSelect(selectedItem: T) {
  if (props.valueKey) {
    modelValue.value = getValue(selectedItem);
    emit("select", getValue(selectedItem));
  } else {
    modelValue.value = selectedItem;
    emit("select", selectedItem);
  }
  isOpen.value = false;
}

// HELPERS
const selectedOption = computed(() =>
  props.valueKey
    ? props.items.find((opt) => getValue(opt) === modelValue.value)
    : props.items.find((opt) => opt === modelValue.value),
);

const getLabel = (item: T) => String(item[props.labelKey]);
const getValue = (item: T) => String(item[props.valueKey]);
const getSymbol = (item: T) => String(item[props.symbolKey]);
const isSelected = (item: T) =>
  props.valueKey ? item[props.valueKey] === modelValue.value : item === modelValue.value;
</script>

<template>
  <!-- Desktop -->
  <div class="group relative flex flex-col gap-1" :class="props.contentClass">
    <Label v-if="label" class="group-aria-invalid:text-destructive mb-1 ml-1 font-medium">{{ label }}</Label>

    <USelect
      v-model:open="isOpen"
      v-if="!isMobile"
      :items="props.items"
      :disabled="props.disabled"
      :variant="variant"
      v-model="modelValue"
      @update:model-value="(v: ModelValue<T>) => emit('select', v)"
      :value-key="valueKeyStr"
      :label-key="labelKeyStr"
      :class="cn('w-full', props.triggerClass)"
      :placeholder="placeholder"
      size="xl"
    >
      <template #item="{ item }">
        <Icon :name="item?.icon" v-if="item && item.icon" class="h-4 w-4" />
        <span v-else-if="item?.symbol" class="text-muted-foreground">{{ getSymbol(item) }}</span>
        {{ getLabel(item) }}
      </template>
    </USelect>

    <UDrawer v-else v-model:open="isOpen" :title="props.title" :description="props.description" handleOnly>
      <UButton
        :variant="variant"
        :color="color"
        size="xl"
        class="justify-start"
        :class="cn('w-full justify-start', props.triggerClass)"
      >
        <span v-if="selectedOption">{{ getLabel(selectedOption) }}</span>
        <span class="text-dimmed text- font-normal" v-else>{{ placeholder }}</span>

        <template #trailing>
          <Icon name="chevronDown" class="ml-auto h-4 w-4 shrink-0 opacity-50" />
        </template>
      </UButton>

      <template #body>
        <div class="flex flex-col gap-1 overflow-y-auto pb-2">
          <UButton
            v-for="item in props.items"
            :key="getValue(item)"
            :label="getLabel(item)"
            :active="isSelected(item)"
            @click="handleSelect(item)"
            variant="ghost"
            size="xl"
            class="text-lg"
            color="neutral"
            active-color="primary"
            activeVariant="subtle"
          >
            <template #leading>
              <Icon :name="item.icon" v-if="item.icon" class="h-4 w-4" />
              <span v-if="item.symbol" class="text-muted-foreground">{{ item.symbol }}</span>
            </template>
          </UButton>
        </div>
      </template>
    </UDrawer>
  </div>
</template>
