<script setup lang="ts">
import { computed, type HTMLAttributes, ref } from "vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { useVehicles } from "@/lib/queries/vehicles/vehicle-queries.ts";
import VehicleSelectContent from "@/components/vehicle-select/VehicleSelectContent.vue";
import { AppIcons } from "@/assets/AppIcons";

interface VehicleSelectProps {
  placeholder?: string;
  disabled?: boolean;
  title?: string;
  description?: string;
  triggerClass?: HTMLAttributes["class"];
  contentClass?: HTMLAttributes["class"];
  showOdometer?: boolean;
}
const props = defineProps<VehicleSelectProps>();

const emit = defineEmits<{
  valueChange: [value: string];
}>();

const modelValue = defineModel("value", {
  type: String,
});

const isMobile = useIsMobile();
const isOpen = ref(false);

const searchTerm = ref("");

const { data: vehicles, isLoading, isError } = useVehicles();

const vehicleItems = computed(() =>
  vehicles.value?.map((vehicle) => ({
    ...vehicle,
    type: undefined,
    vehicleType: vehicle.type,
  })),
);

const selectedVehicle = computed(() => vehicles.value?.find((vehicle) => vehicle.id === modelValue.value));

function handleSelect(value: string) {
  modelValue.value = value;
  emit("valueChange", value);
  isOpen.value = false;
}
</script>

<template>
  <!-- Desktop Dropdown-->
  <template v-if="!isMobile">
    <USelectMenu
      v-model:open="isOpen"
      v-model:search-term="searchTerm"
      v-model="modelValue"
      :placeholder="props.placeholder"
      :aria-label="selectedVehicle?.name ?? props.placeholder"
      variant="subtle"
      :disabled="props.disabled"
      :title="props.title"
      :description="props.description"
      :items="vehicleItems"
      description-key="licensePlate"
      value-key="id"
      label-key="name"
      :searchable="true"
      :loading="isLoading"
      :error="isError"
      :ui="{
        base: 'bg-muted',
        content: 'w-fit min-w-(--reka-popper-anchor-width) surface-2 ',
        item: 'items-center ',
        itemDescription: 'text-xs text-dimmed',
        itemLabel: 'text-sm font-medium',
      }"
    >
      <template #item-leading="{ item }">
        <VehicleAvatar class="h-8 w-12" sizes="48px" :image="item.image" :type="item.vehicleType.code" />
      </template>
    </USelectMenu>
  </template>

  <!-- Mobile Drawer -->
  <UDrawer v-else v-model:open="isOpen" title="Select a vehicle" :description="props.description" handle-only>
    <UButton
      type="button"
      variant="subtle"
      size="xl"
      :disabled="props.disabled"
      class="justify-between [&_svg]:text-muted"
      :class="selectedVehicle ? 'text-highlighted' : 'text-muted'"
      :label="selectedVehicle ? selectedVehicle.name : props.placeholder"
      :trailing-icon="AppIcons.chevronDown"
    />

    <template #body>
      <VehicleSelectContent :vehicles :isLoading :isError :selectedVehicle @select="handleSelect" />
    </template>
  </UDrawer>
</template>
