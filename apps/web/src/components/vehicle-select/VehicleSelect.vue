<script setup lang="ts">
import { computed, type HTMLAttributes, ref } from "vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { useVehicles } from "@/lib/queries/vehicles/vehicle-queries.ts";
import VehicleSelectContent from "@/components/vehicle-select/VehicleSelectContent.vue";
import VehicleSelectTrigger from "@/components/vehicle-select/VehicleSelectTrigger.vue";
import { cn } from "@/lib/utils.ts";

interface VehicleSelectProps {
  value?: string;
  placeholder?: string;
  disabled?: boolean;
  title?: string;
  description?: string;
  triggerClass?: HTMLAttributes["class"];
  contentClass?: HTMLAttributes["class"];
}
const props = defineProps<VehicleSelectProps>();
const emit = defineEmits<{
  valueChange: [value: string];
}>();

const isMobile = useIsMobile();
const isOpen = ref(false);

const { data: vehicles, isLoading, isError } = useVehicles();

const selectedVehicle = computed(() =>
  vehicles?.value?.find((vehicle) => vehicle.vehicleData.id === props.value),
);

function handleSelect(value: string) {
  emit("valueChange", value);
  isOpen.value = false;
}
</script>

<template>
  <!-- Desktop Dropdown-->
  <template v-if="!isMobile">
    <DropdownMenu v-model:open="isOpen">
      <DropdownMenuTrigger
        asChild
        class="w-full"
        :disabled="props.disabled"
        :class="cn(props.disabled && 'cursor-not-allowed! opacity-50')"
      >
        <VehicleSelectTrigger :selectedVehicle :placeholder :class="triggerClass" />
      </DropdownMenuTrigger>

      <DropdownMenuContent :class="contentClass" same-width align="start">
        <VehicleSelectContent
          :vehicles
          :isLoading
          :isError
          :selectedVehicle
          @select="handleSelect"
        />
      </DropdownMenuContent>
    </DropdownMenu>
  </template>

  <!-- Mobile Drawer -->
  <UDrawer v-else v-model:open="isOpen" title="Select a vehicle" :description="props.description">
    <VehicleSelectTrigger
      :selectedVehicle
      :placeholder
      :disabled="props.disabled"
      :class="cn(triggerClass, props.disabled && 'cursor-not-allowed! opacity-50')"
    />
    <template #body>
      <VehicleSelectContent :vehicles :isLoading :isError :selectedVehicle @select="handleSelect" />
    </template>
  </UDrawer>
</template>
