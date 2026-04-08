<script lang="ts" setup>
import type { ToasterProps } from "vue-sonner";
import { Toaster as Sonner } from "vue-sonner";

const props = defineProps<ToasterProps>();
</script>

<template>
  <Sonner
    class="toaster group"
    v-bind="props"
    :toast-options="{
      class: 'toaster group rounded px-3 py-2 flex items-center gap-2',

      classes: {
        icon: '[&_svg]:size-full size-7!',
        success: 'toaster-success',
        toast: 'group border bg-card! text-foreground shadow-lg',
        title: 'text-foreground text-base',
        description: 'text-muted-foreground!',
        actionButton: 'bg-primary text-primary-foreground',
        cancelButton: 'bg-muted text-muted-foreground',
        error: 'border-destructive/80!  [&_svg]:fill-destructive! ',
        warning: 'border-warning  [&_svg]:text-warning',
      },
    }"
  />
</template>
