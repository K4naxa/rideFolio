<script setup lang="ts">
import type { HTMLAttributes } from "vue";
import { cn } from "@/lib/utils";
import { useField } from "vee-validate";
import Label from "../label/Label.vue";

interface InputProps {
  class?: HTMLAttributes["class"];
  textClass?: HTMLAttributes["class"];
  modelValue?: string;
  initialValue?: string | null;

  name: string;
  validator?: string;
  label?: string;
  placeholder?: string;

  validateOnChange?: boolean;
  validateOnBlur?: boolean;
  maxlength?: number;

  toUpperCase?: boolean;
}

const props = withDefaults(defineProps<InputProps>(), {
  InputProps: {
    type: String,
  },
  validator: undefined,
  initialValue: undefined,
  validateOnChange: false,
  validateOnBlur: true,

  toUpperCase: false,
});

const { value, errorMessage, validate, setErrors } = useField(props.name, props.validator, {
  initialValue: props.initialValue,
  validateOnValueUpdate: props.validateOnChange,
});

function handleInput() {
  if (props.toUpperCase) value.value = String(value.value).toUpperCase();
  setErrors("");
}

async function handleBlur() {
  if (props.validateOnBlur) await validate();
}
</script>

<template>
  <div :aria-invalid="!!errorMessage" :class="cn('flex w-full flex-col', props.class)">
    <Label v-if="label" class="mb-2 ml-1 font-medium group-aria-invalid:text-error">{{ label }}</Label>

    <div class="relative">
      <textarea
        v-model="value"
        :name="props.name"
        :placeholder="props.placeholder"
        :maxlength="props.maxlength"
        :aria-invalid="!!errorMessage"
        @input="handleInput"
        @blur="handleBlur"
        :class="
          cn(
            'flex field-sizing-content min-h-16 w-full rounded-md border bg-elevated px-3 py-2 pb-4 text-base shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-error aria-invalid:ring-error/20',
            props.textClass,
          )
        "
      />
      <p v-if="props.maxlength" class="absolute right-2 bottom-1 mt-1 ml-2 text-sm text-muted">
        {{ value?.length }} / {{ props.maxlength }}
      </p>
    </div>
    <p v-if="errorMessage" class="mt-1 ml-2 text-sm text-error">{{ errorMessage }}</p>
  </div>
</template>
