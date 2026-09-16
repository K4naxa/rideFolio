<!-- Field chip is only used as a visual wrapper for a trigger
     it does not hold any slots -->
<script setup lang="ts">
import { computed, type Component, type HTMLAttributes } from "vue";
import type { IconProps } from "../icons/Icon.vue";
import { cn } from "@/lib/utils.ts";

type Tone = "default" | "error";

const props = withDefaults(
  defineProps<{
    icon?: IconProps["name"] | Component;
    value: string | number | undefined | null;
    placeholder: string;
    readonly?: boolean;
    label?: string;
    tone?: Tone;
    iconTone?: Tone;
    iconClass?: string;
    disabled?: boolean;
    class?: HTMLAttributes["class"];
  }>(),
  {
    tone: "default",
    readonly: false,
    disabled: false,
  },
);

const hasValue = computed(() => props.value !== undefined && props.value !== null && props.value !== "");

const emit = defineEmits<{
  (e: "clear"): void;
}>();
</script>

<template>
  <UTooltip :text="label" :disabled="!label">
    <button
      type="button"
      color="neutral"
      :disabled="readonly || disabled"
      variant="subtle"
      :class="
        cn(
          'flex  w-fit items-center gap-2 rounded-lg border  px-2 py-1.5  text-xs',
          props.tone === 'error' ? 'border-error/50! text-error' : 'border-default/50 text-default',
          props.readonly ? 'bg-muted/50' : 'bg-muted',
          props.disabled ? 'opacity-50 pointer-events-none' : 'cursor-default',
          !hasValue && 'text-toned',
          props.tone === 'error' && hasValue && 'text-error',
          props.class,
        )
      "
    >
      <!-- Icon -->
      <div :class="cn('flex items-center', props.iconTone === 'error' && hasValue && 'text-error')">
        <Icon
          v-if="typeof props.icon === 'string'"
          :name="props.icon"
          :class="cn('size-3.5 text-inherit', props.iconClass)"
        />
        <component v-else-if="props.icon" :is="props.icon" :class="cn('size-3.5 text-inherit', props.iconClass)" />
      </div>

      <!-- Value -->
      <span>
        {{ hasValue ? props.value : props.placeholder }}
      </span>

      <UButton
        size="xs"
        variant="ghost"
        color="error"
        v-if="!props.readonly && hasValue"
        class="ml-auto rounded-full p-1 text-muted hover:text-error"
        @click.stop="emit('clear')"
      >
        <Icon name="close" class="size-3" />
      </UButton>
    </button>
  </UTooltip>
</template>
