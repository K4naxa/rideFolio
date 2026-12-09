<script setup lang="ts">
import { computed, ref } from "vue";
import { createReusableTemplate } from "@vueuse/core";
import type { Vehicle } from "@repo/validation";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import VehicleSelectContent from "@/components/vehicle-select/VehicleSelectContent.vue";
import { AppIcons } from "@/assets/AppIcons";

/**
 * The multi-select sibling of VehicleSelect: same searchable menu on desktop and
 * the same drawer list on mobile, but rows toggle instead of closing the picker.
 * Takes the candidate vehicles as a prop, since callers offer a subset (your own
 * vehicles, or a group's) rather than everything you can see.
 */
const props = withDefaults(
  defineProps<{
    vehicles: Vehicle[];
    placeholder?: string;
    title?: string;
    description?: string;
    disabled?: boolean;
    /** Set when rendered inside another drawer, so vaul stacks the two instead of fighting. */
    nested?: boolean;
  }>(),
  { placeholder: "Select vehicles", title: "Select vehicles" },
);

const selectedIds = defineModel<string[]>({ default: () => [] });

const [DefineTriggerContent, TriggerContent] = createReusableTemplate();

const isMobile = useIsMobile();
const isOpen = ref(false);
const searchTerm = ref("");

// `type` clashes with USelectMenu's own item `type` key, so it rides along as `vehicleType`.
const vehicleItems = computed(() =>
  props.vehicles.map((vehicle) => ({ ...vehicle, type: undefined, vehicleType: vehicle.type })),
);

const selectedVehicles = computed(() => props.vehicles.filter((vehicle) => selectedIds.value.includes(vehicle.id)));

const triggerLabel = computed(() => {
  const selected = selectedVehicles.value;
  if (selected.length === 0) return props.placeholder;
  if (selected.length === 1) return selected[0]!.name;
  return `${selected.length} vehicles`;
});

function toggle(id: string) {
  selectedIds.value = selectedIds.value.includes(id)
    ? selectedIds.value.filter((selectedId) => selectedId !== id)
    : [...selectedIds.value, id];
}
</script>

<template>
  <!-- Trigger content, shared so the mobile button reads exactly like the desktop select -->
  <DefineTriggerContent>
    <span class="flex min-w-0 items-center gap-2">
      <span v-if="selectedVehicles.length" class="flex shrink-0 -space-x-2">
        <VehicleAvatar
          v-for="vehicle in selectedVehicles.slice(0, 3)"
          :key="vehicle.id"
          sizes="30px"
          class="h-5 w-7.5 ring-2 ring-(--ui-bg)"
          :image="vehicle.image"
          :type="vehicle.type.code"
        />
      </span>
      <span class="truncate" :class="selectedVehicles.length ? 'text-highlighted' : 'text-dimmed'">
        {{ triggerLabel }}
      </span>
    </span>
  </DefineTriggerContent>

  <!-- Desktop dropdown -->
  <USelectMenu
    v-if="!isMobile"
    v-model:open="isOpen"
    v-model:search-term="searchTerm"
    v-model="selectedIds"
    multiple
    :placeholder="props.placeholder"
    variant="subtle"
    :disabled="props.disabled"
    :items="vehicleItems"
    description-key="licensePlate"
    value-key="id"
    label-key="name"
    :ui="{
      base: 'bg-muted w-full',
      content: 'w-fit min-w-(--reka-popper-anchor-width) surface-2',
      item: 'items-center',
      itemDescription: 'text-xs text-dimmed',
      itemLabel: 'text-sm font-medium',
    }"
  >
    <template #default>
      <TriggerContent />
    </template>

    <template #item-leading="{ item }">
      <VehicleAvatar class="h-8 w-12" sizes="48px" :image="item.image" :type="item.vehicleType.code" />
    </template>
  </USelectMenu>

  <!-- Mobile drawer: rows toggle, Done closes -->
  <UDrawer
    v-else
    v-model:open="isOpen"
    :nested="props.nested"
    :title="props.title"
    :description="props.description"
    handle-only
  >
    <UButton
      type="button"
      variant="subtle"
      color="neutral"
      size="xl"
      :disabled="props.disabled"
      class="w-full justify-between bg-muted font-normal [&_svg]:text-muted"
      :trailing-icon="AppIcons.chevronDown"
    >
      <TriggerContent />
    </UButton>

    <template #body>
      <VehicleSelectContent
        :vehicles="props.vehicles"
        :is-loading="false"
        :is-error="false"
        :selected-ids="selectedIds"
        @select="toggle"
      />
    </template>

    <template #footer>
      <UButton
        size="xl"
        class="w-full justify-center"
        :label="selectedIds.length ? `Done · ${selectedIds.length} selected` : 'Done'"
        @click="isOpen = false"
      />
    </template>
  </UDrawer>
</template>
