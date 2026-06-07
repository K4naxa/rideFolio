<script setup lang="ts">
import { useThemeStore } from "@/stores/theme.ts";
import { computed } from "vue";
import { AppIcons } from "@/assets/AppIcons.ts";

const themeStore = useThemeStore();

const active = computed({
  get: () => themeStore.theme,
  set: (theme) => themeStore.setTheme(theme),
});

const items = [
  {
    icon: AppIcons.lightMode,
    value: "light",
  },
  {
    icon: AppIcons.darkMode,
    value: "dark",
  },
  {
    icon: AppIcons.systemMode,
    value: "system",
  },
];
</script>

<template>
  <UTabs v-model="active" :content="false" size="xs" color="neutral" :items="items" />
</template>
