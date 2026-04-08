<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";
import { useThemeStore } from "@/stores/theme.ts";

const themeStore = useThemeStore();
</script>

<template>
  <div class="bg-muted rounded border p-0.5">
    <button
      type="button"
      class="rounded px-2 py-1.5"
      :class="themeStore.theme === 'light' && 'bg-card shadow-sm'"
      @click="themeStore.setTheme('light')"
    >
      <Icon name="lightMode" class="size-3.5" />
    </button>
    <button
      type="button"
      class="rounded px-2 py-1.5"
      :class="themeStore.theme === 'dark' && 'bg-card shadow-sm'"
      @click="themeStore.setTheme('dark')"
    >
      <Icon name="darkMode" class="size-3.5" />
    </button>

    <button
      type="button"
      class="rounded px-2 py-1.5"
      :class="themeStore.theme === 'system' && 'bg-card shadow-sm'"
      @click="themeStore.setTheme('system')"
    >
      <Icon name="systemMode" class="size-3.5" />
    </button>
  </div>
</template>

<style scoped></style>
