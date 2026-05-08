<script setup lang="ts">
import DateTimeInput from "@/components/forms/DateTimeInput.vue";
import { useField } from "vee-validate";

const props = defineProps<{
  name: string;
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  disableFuture?: boolean;
  preventDeselect?: boolean;

  validator?: string;
  initialValue?: Date;
  validateOnChange?: boolean;
}>();
const { value, errorMessage, handleChange, handleBlur } = useField<Date | undefined>(
  () => props.name,
  props.validator,
  {
    initialValue: props.initialValue ?? undefined,
    validateOnValueUpdate: props.validateOnChange ?? false,
  },
);
</script>

<template>
  <DateTimeInput
    :modelValue="value"
    :label="props.label"
    :placeholder="props.placeholder"
    :disabled="props.disabled"
    :error-message="errorMessage"
    :disable-future="props.disableFuture"
    :preventDeselect="props.preventDeselect"
    @update:modelValue="handleChange"
    @blur="handleBlur"
  />
</template>

<style scoped></style>
