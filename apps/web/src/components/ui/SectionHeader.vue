<script setup lang="ts">
import { type HTMLAttributes } from "vue";
import { cn } from "@/lib/utils.ts";

const props = defineProps<{
  class?: HTMLAttributes["class"];
}>();
</script>

<template>
  <h4 :class="cn('text-muted-foreground text-xs font-medium tracking-wide uppercase', props.class)">
    <slot />
  </h4>
</template>

<style scoped></style>
