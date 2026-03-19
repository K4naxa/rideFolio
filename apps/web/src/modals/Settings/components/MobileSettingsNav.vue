<script setup lang="ts">
import { DialogHeader, DialogTitle } from "@/components/ui/dialog";
import Icon from "@/components/icons/Icon.vue";
import { settingTabs } from "@/modals/Settings/SettingTypes.ts";

const emit = defineEmits<{
  (e: "selectTab", tabId: string): void;
}>();
</script>

<template>
  <div class="flex flex-col">
    <DialogHeader class="border-b px-2 py-3">
      <DialogTitle class="text-lg">Settings</DialogTitle>
    </DialogHeader>

    <!-- Navigation list -->
    <nav class="flex flex-col py-2">
      <button
        v-for="tab in settingTabs"
        :key="tab.id"
        @click="emit('selectTab', tab.id)"
        class="hover:bg-sidebar-accent active:bg-muted flex items-center gap-3.5 px-5 py-3.5 text-left transition-colors"
      >
        <div class="bg-primary/10 grid size-9 shrink-0 place-items-center rounded-lg">
          <Icon :name="tab.icon" class="text-primary size-[1.125rem]" />
        </div>
        <div class="min-w-0 flex-1">
          <p class="text-foreground text-sm font-medium">{{ tab.label }}</p>
          <p class="text-muted-foreground text-xs">{{ tab.description }}</p>
        </div>
        <Icon name="chevronRight" class="text-muted-foreground/60 size-4 shrink-0" />
      </button>
    </nav>
  </div>
</template>

<style scoped></style>
