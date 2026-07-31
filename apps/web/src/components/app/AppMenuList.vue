<script setup lang="ts">
/**
 * AppMenuList — the container for a run of AppMenuRow.
 *
 * WHAT IT IS
 * A landmark-free `<nav>` that pulls its rows 8px wider than the surface
 * padding, so a row's press-band bleeds slightly past the text column while the
 * text itself stays aligned with everything else on the sheet. That offset is
 * the whole reason this exists: get it wrong at one call site and that menu
 * quietly drifts from the rest.
 *
 * USE IT FOR
 *  - Any group of AppMenuRow, including a group of one
 *
 * GROUPING
 * Use a second list rather than a divider inside one list when the rows differ
 * in kind — destructive actions, or a settings group under its own caption.
 * `label` renders the caption and names the nav for screen readers.
 *
 * DO NOT USE IT FOR
 *  - Lists of data. See AppItemCard.
 */
import { type HTMLAttributes } from "vue";
import AppMonoLabel from "@/components/app/AppMonoLabel.vue";
import { cn } from "@/lib/utils.ts";

const props = defineProps<{
  /** Caption above the group. Also becomes the nav's accessible name. */
  label?: string;
  class?: HTMLAttributes["class"];
}>();
</script>

<template>
  <div :class="cn('flex flex-col gap-1.5', props.class)">
    <AppMonoLabel v-if="props.label" class="px-2">{{ props.label }}</AppMonoLabel>
    <nav :aria-label="props.label" class="-mx-2 flex flex-col">
      <slot />
    </nav>
  </div>
</template>
