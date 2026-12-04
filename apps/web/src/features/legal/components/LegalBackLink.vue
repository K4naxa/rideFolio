<script setup lang="ts">
import { AppIcons } from "@/assets/AppIcons.ts";
import { useLegalBackLink } from "../composables/useLegalBackLink.ts";

withDefaults(defineProps<{ iconOnly?: boolean }>(), { iconOnly: false });
const back = useLegalBackLink();
</script>

<template>
  <UButton
    :to="back.to"
    variant="ghost"
    color="neutral"
    :icon="AppIcons.arrowLeft"
    :label="iconOnly ? undefined : back.label"
    :aria-label="back.label"
  />
</template>
