<script setup lang="ts">
import type { Quicklink } from "@repo/validation";
import { getFaviconUrl } from "@/lib/utils";
import { AppIcons } from "@/assets/AppIcons.ts";

const props = defineProps<{ link: Quicklink; editing: boolean }>();
const emit = defineEmits<{ edit: []; delete: [] }>();

/*
  Edit mode is a state of this tile, never a different tile: the anchor keeps its href
  and its element identity in both modes, and editing only suppresses the navigation so
  the tap reaches the dropdown trigger underneath. Swapping elements here used to tear
  down the whole grid on toggle, which shifted the page under the user on mobile.
*/
function handleClick(event: MouseEvent) {
  if (props.editing) event.preventDefault();
}
</script>

<template>
  <ResponsiveDropdown
    :title="link.name"
    :description="link.description ?? undefined"
    :disabled="!editing"
    :items="[
      { label: 'Edit', icon: AppIcons.edit, action: () => emit('edit'), disabled: true },
      { label: 'Delete', icon: AppIcons.trash, action: () => emit('delete'), color: 'error' },
    ]"
  >
    <a
      :href="link.url"
      target="_blank"
      rel="noopener noreferrer"
      class="group flex cursor-pointer flex-col items-center justify-center gap-2 rounded p-4 text-sm text-muted transition-colors outline-none hover:bg-accented hover:text-default focus-visible:ring-[3px] focus-visible:ring-primary/50"
      @click="handleClick"
    >
      <!--
        The wiggle lives on this inner wrapper, never on the trigger itself: the trigger is
        the dropdown's floating-ui anchor, and rotating it changes its bounding rect every
        frame, which drags/offsets the open menu. Paused while open so the tile sits still
        under its own menu.
      -->
      <span
        class="flex flex-col gap-2 items-center justify-center motion-reduce:animate-none group-data-[state=open]:[animation-play-state:paused]"
        :class="editing && 'animate-wiggle'"
      >
        <img
          :src="getFaviconUrl(link.url)"
          :alt="'favicon for ' + link.name"
          class="rounded object-cover size-8 lg:size-12"
        />
        <span class="font-semibold">{{ link.name }}</span>
      </span>
    </a>
  </ResponsiveDropdown>
</template>
