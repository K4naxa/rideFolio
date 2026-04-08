<script setup lang="ts">
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import SidebarMenuButton from "../../ui/sidebar/SidebarMenuButton.vue";
import Icons from "@/components/icons/Icon.vue";
import { useActionOptions } from "@/lib/composables/useActionOptions.ts";
import Icon from "@/components/icons/Icon.vue";

const { actionOptions } = useActionOptions();
</script>

<template>
  <Popover>
    <PopoverTrigger as-child>
      <SidebarMenuButton class="mb-4 w-full" variant="secondary">
        <span class="">
          <Icons name="plus" />
        </span>
        Add Activity
      </SidebarMenuButton>
    </PopoverTrigger>
    <PopoverContent side="right" align="start" class="flex flex-col p-1">
      <button
        v-for="option in actionOptions"
        :key="option.label"
        :data-cy="option.cypressDataAttr"
        class="hover:bg-popover-hover flex items-start gap-4 rounded px-3 py-2 text-left"
        @click="option.onClick()"
      >
        <span :class="['flex items-center justify-center rounded p-2', option.iconBg]">
          <Icon :name="option.icon" :class="['size-5', option.iconColor]" />
        </span>
        <span class="flex flex-col">
          <span class="text-foreground/90 leading-tight font-medium">{{ option.label }}</span>
          <span class="text-muted-foreground text-sm leading-snug">{{ option.description }}</span>
        </span>
      </button>
    </PopoverContent>
  </Popover>
</template>

<style scoped></style>
