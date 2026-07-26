<script setup lang="ts">
/**
 * SidebarCreateLogPopover — the sidebar's primary action.
 *
 * The trigger matches the design exactly: a full-width bone fill, 40px tall
 * with a 12px radius, reading "+ New activity". It is the only solid primary
 * surface in the whole rail, which is what makes it the obvious thing to press.
 *
 * The design canvases contain no menu for this button, so the panel below is
 * built from the design's own vocabulary rather than invented: mono type label,
 * neutral icon tile, dimmed description.
 *
 * Note on colour: the log-type hues (`option.iconBg` / `option.iconColor`) are
 * deliberately not used here. The design does not colour-code log types — see
 * §1.6 of the migration plan. `useActionOptions` still exposes those fields
 * because MobileCreateLogDrawer has not been migrated yet.
 */
import Icon from "@/components/icons/Icon.vue";
import { useActionOptions } from "@/lib/composables/useActionOptions.ts";
import { ref } from "vue";
import { AppIcons } from "@/assets/AppIcons.ts";

const { actionOptions } = useActionOptions();

const isOpen = ref(false);

function choose(onClick: () => void) {
  onClick();
  isOpen.value = false;
}
</script>

<template>
  <UPopover v-model:open="isOpen" :content="{ side: 'right', align: 'start' }">
    <UButton
      :icon="AppIcons.plus"
      label="New activity"
      color="primary"
      variant="solid"
      block
      class="h-10 rounded-xl font-semibold"
    />

    <template #content>
      <div class="flex w-64 flex-col gap-0.5 p-2">
        <AppMonoLabel class="px-2 pt-1 pb-2">New activity</AppMonoLabel>

        <button
          v-for="option in actionOptions"
          :key="option.label"
          type="button"
          :data-cy="option.cypressDataAttr"
          class="hover:bg-accent group focus-visible:ring-primary/50 flex items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors duration-75 focus:outline-none focus-visible:ring-2"
          @click="choose(option.onClick)"
        >
          <span
            class="bg-accented group-hover:bg-elevated flex shrink-0 items-center justify-center rounded-md p-2"
          >
            <Icon :name="option.icon" class="text-toned size-4" />
          </span>
          <span class="flex min-w-0 flex-col gap-0.5">
            <span class="text-highlighted text-sm leading-tight font-medium">
              {{ option.label }}
            </span>
            <span class="text-dimmed text-sm leading-snug">{{ option.description }}</span>
          </span>
        </button>
      </div>
    </template>
  </UPopover>
</template>
