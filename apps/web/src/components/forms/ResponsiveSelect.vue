<script setup lang="ts">
import Icon, { type IconProps } from "@/components/icons/Icon.vue";
import type { SelectItem } from "@nuxt/ui";

import { useIsMobile } from "@/lib/composables/useMediaQuery";
import { computed, type HTMLAttributes, ref } from "vue";
import Label from "../ui/label/Label.vue";
import { cn } from "@/lib/utils.ts";

export type ResponsiveSelectOption = SelectItem & {
  value: string;
  label: string;
  icon?: IconProps["name"] | null;
  symbol?: string;
  disabled?: boolean;
};

const modelValue = defineModel<string | undefined>();

interface Props {
  options: ResponsiveSelectOption[];
  placeholder?: string;
  title?: string;
  label?: string;
  description?: string;
  disabled?: boolean;
  triggerClass?: HTMLAttributes["class"];
  contentClass?: HTMLAttributes["class"];
  variant?: "outline" | "ghost" | "soft" | "subtle" | undefined;
  color?: "primary" | "secondary" | "neutral" | "info" | "success" | "warning" | "error";
}

const props = withDefaults(defineProps<Props>(), {
  placeholder: "Select an option",
  title: "Select Option",
  description: "",
  disabled: false,
  inputStyle: false,
  variant: "outline",
  color: "neutral",
});

const emit = defineEmits<{
  select: [value: string];
}>();

const isMobile = useIsMobile();
const isOpen = ref(false);

const selectedOption = computed(() => props.options.find((opt) => opt.value === modelValue.value));

function handleSelect(selectedValue: string) {
  modelValue.value = selectedValue;

  if (selectedValue) emit("select", selectedValue);

  isOpen.value = false;
}

// function getItemIcon(value: string | undefined) {
//   if (!value) return;
//
//   const item = props.options.find((opt) => opt.value === value);
//   return item?.icon;
// }
//
// function getItemSymbol(value: string | undefined) {
//   if (!value) return;
//   const item = props.options.find((opt) => opt.value === value);
//   return item?.symbol;
// }
</script>

<template>
  <!-- Desktop -->
  <div class="group relative flex w-full flex-col gap-1" :class="props.contentClass">
    <Label v-if="label" class="group-aria-invalid:text-destructive mb-1 ml-1 font-medium">{{ label }}</Label>

    <USelect
      v-model:open="isOpen"
      v-if="!isMobile"
      :items="props.options"
      :variant="variant"
      v-model="modelValue"
      :class="props.triggerClass"
      :placeholder="placeholder"
      size="xl"
    >
      <template #item="{ item }">
        <Icon :name="item?.icon" v-if="item && item.icon" class="h-4 w-4" />
        <span v-else-if="item?.symbol" class="text-muted-foreground">{{ item?.symbol }}</span>
        {{ item?.label }}
      </template>
    </USelect>

    <UDrawer
      v-else
      v-model:open="isOpen"
      :title="props.title"
      :description="props.description"
      class="w-full"
      handleOnly
    >
      <UButton
        :variant="variant"
        :color="color"
        size="xl"
        class="justify-start"
        :class="cn('w-fit justify-start', props.triggerClass)"
      >
        <span v-if="selectedOption">{{ selectedOption.label }}</span>
        <span class="text-dimmed text- font-normal" v-else>{{ placeholder }}</span>

        <template #trailing>
          <Icon name="chevronDown" class="ml-auto h-4 w-4 shrink-0 opacity-50" />
        </template>
      </UButton>

      <template #body>
        <div class="flex flex-col gap-1 overflow-y-auto overscroll-contain pb-2">
          <UButton
            v-for="option in props.options"
            :key="option.value"
            :label="option.label"
            :value="option.value"
            :active="option.value === modelValue"
            @click="handleSelect(option.value)"
            variant="link"
            size="xl"
            class="text-lg"
            color="neutral"
            active-color="primary"
            activeVariant="subtle"
          >
            <template #leading>
              <Icon :name="option.icon" v-if="option.icon" class="h-4 w-4" />
              <span v-if="option.symbol" class="text-muted-foreground">{{ option.symbol }}</span>
            </template>
          </UButton>
        </div>
      </template>
    </UDrawer>
  </div>
</template>
