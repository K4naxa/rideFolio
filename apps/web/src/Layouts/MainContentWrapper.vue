<script setup lang="ts">
import type { HtmlHTMLAttributes } from "vue";
import { cn } from "@/lib/utils.ts";

const props = defineProps<{
  class?: HtmlHTMLAttributes["class"];
}>();
</script>

<template>
  <div :class="cn('mainContentPadding mx-auto h-full w-full max-w-370', props.class)">
    <slot />
  </div>
</template>