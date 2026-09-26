<script setup lang="ts">
import { useThemeStore } from "@/stores/theme.ts";
import { computed } from "vue";
import { AppIcons } from "@/assets/AppIcons.ts";
import type { TabsItem } from "@nuxt/ui";

const props = withDefaults(
  defineProps<{
    variant: "small" | "big";
  }>(),
  {
    variant: "small",
  },
);
const themeStore = useThemeStore();

const active = computed({
  get: () => themeStore.theme,
  set: (theme) => themeStore.setTheme(theme),
});

const items = [
  {
    icon: AppIcons.lightMode,
    label: "light",
    value: "light",
  },
  {
    icon: AppIcons.darkMode,
    label: "dark",
    value: "dark",
  },
  {
    icon: AppIcons.systemMode,
    label: "system",
    value: "system",
  },
] satisfies TabsItem[];
</script>

<template>
  <UTabs
    v-if="props.variant === 'small'"
    v-model="active"
    :content="false"
    size="xs"
    color="neutral"
    :items="items"
    :ui="{ label: 'hidden' }"
  />
  <UTabs
    v-else
    v-model="active"
    :content="false"
    color="neutral"
    :items="items"
    size="sm"
    :ui="{
      list: 'justify-around w-full',
      trigger: 'grow flex-col gap-1 py-1',
      label: 'text-2xs',
    }"
  />
</template>
