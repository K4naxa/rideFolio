<script setup lang="ts">
import type { DropdownMenuItem } from "@nuxt/ui";
import { AppIcons } from "@/assets/AppIcons.ts";
import ResponsiveDropdown from "@/components/forms/ResponsiveDropdown.vue";

/** The ⋯ menu on a group vehicle or pending invite: the same trigger every layout uses. */
defineProps<{ title: string; label: string; items: DropdownMenuItem[] }>();
</script>

<template>
  <ResponsiveDropdown :title="title" :items="items">
    <UButton
      :icon="AppIcons.dotsHorizontal"
      variant="ghost"
      color="neutral"
      size="sm"
      class="text-dimmed"
      :aria-label="label"
    />
  </ResponsiveDropdown>
</template>
