<script setup lang="ts">
import type { CheckboxRootEmits, CheckboxRootProps } from "reka-ui";
import { CheckboxIndicator, CheckboxRoot, useForwardPropsEmits } from "reka-ui";
import type { HTMLAttributes } from "vue";
import { reactiveOmit } from "@vueuse/core";
import { Check } from "@lucide/vue";
import { cn } from "@/lib/utils";

const props = withDefaults(
  defineProps<
    CheckboxRootProps & { class?: HTMLAttributes["class"]; variant?: "primary" | "secondary" }
  >(),
  {
    class: "",
    variant: "primary",
  },
);
const emits = defineEmits<CheckboxRootEmits>();

const delegatedProps = reactiveOmit(props, "class");

const forwarded = useForwardPropsEmits(delegatedProps, emits);
</script>

<template>
  <CheckboxRoot
    data-slot="checkbox"
    v-bind="forwarded"
    :class="
      cn(
        'peer border-foreground/30 bg-elevated focus-visible:ring-primary/50 aria-invalid:ring-error/20 dark:aria-invalid:ring-error/40 aria-invalid:border-error size-4 shrink-0 rounded-sm border shadow-xs transition-shadow outline-none hover:cursor-pointer focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50',
        props.variant === 'primary' &&
          'data-[state=checked]:bg-primary data-[state=checked]:text-inverted data-[state=checked]:border-primary focus-visible:border-primary',
        props.variant === 'secondary' &&
          'data-[state=checked]:bg-inverted data-[state=checked]:text-highlighted data-[state=checked]:border-secondary focus-visible:border-primary',
        props.class,
      )
    "
  >
    <CheckboxIndicator
      data-slot="checkbox-indicator"
      class="grid place-content-center text-current transition-none"
    >
      <slot>
        <Check class="size-3.5" />
      </slot>
    </CheckboxIndicator>
  </CheckboxRoot>
</template>
