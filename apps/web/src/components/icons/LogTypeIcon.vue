<script setup lang="ts">
import type { IconProps } from "@/components/icons/Icon.vue";
import Icon from "@/components/icons/Icon.vue";
import { cn } from "@/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "vue";

const logTypeIconVariants = cva("inline-flex items-center justify-center rounded", {
  variants: {
    type: {
      refill: "bg-refill/10 text-refill",
      maintenance: "bg-maintenance/10 text-maintenance",
      notes: "bg-notes/10 text-notes",
      todo: "bg-todo/10 text-todo",
      "todo-completed": "bg-todo/10 text-todo",
    },
    size: {
      default: "p-2 [&_svg]:size-4",
      lg: "p-3 [&_svg]:size-5",
    },
  },
  defaultVariants: {
    type: "notes",
    size: "default",
  },
});

export type LogIconType = NonNullable<VariantProps<typeof logTypeIconVariants>["type"]>;
type LogSize = NonNullable<VariantProps<typeof logTypeIconVariants>["size"]>;

interface Props {
  type?: LogIconType;
  size?: LogSize;
  /** Optional icon override. Defaults to the matching icon for `type`. */
  icon?: IconProps["name"];
  class?: HTMLAttributes["class"];
}

const props = defineProps<Props>();
</script>

<template>
  <span :class="cn(logTypeIconVariants({ type, size }), props.class)">
    <Icon :name="icon ?? (type as IconProps['name'])" />
  </span>
</template>
