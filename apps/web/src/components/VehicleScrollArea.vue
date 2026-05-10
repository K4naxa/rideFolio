<script setup lang="ts">
import { useModalStore } from "@/stores/modal";
import { useVehiclesAll } from "@/lib/queries/vehicles/vehicle-queries";
import VehicleAvatar from "@/components/vehicles/VehicleAvatar.vue";
import Label from "@/components/ui/label/Label.vue";
import { cn } from "@/lib/utils.ts";
import { useTemplateRef } from "vue";
import { useScrollShadow } from "@nuxt/ui/composables";
import { AppIcons } from "@/assets/AppIcons.ts";

const { data: vehicles } = useVehiclesAll();
const modalStore = useModalStore();
const openCreateVehicleModal = () => {
  modalStore.onOpen("createVehicle");
};

const props = defineProps<{
  size?: "sm" | "md" | "lg";
  class?: string;
}>();

const wrapperEL = useTemplateRef("wrapper");
const { style } = useScrollShadow(wrapperEL, {
  orientation: "horizontal",
});
</script>

<template>
  <nav
    ref="wrapper"
    v-if="vehicles?.length"
    class="scrollbar-macos -mx-4 flex gap-4 overflow-x-auto px-4 py-0.5 sm:-mx-6 sm:px-6 md:gap-6"
    :style="style"
  >
    <RouterLink
      :to="'/vehicles/' + vehicle.vehicleData.id"
      v-for="vehicle in vehicles"
      :key="vehicle.vehicleData.id"
      :class="
        cn(
          'group bg-background hover:bg-muted/50 focus-visible:ring-ring/50 transition-[size, shadow] flex aspect-4/3 shrink-0 cursor-pointer flex-col overflow-hidden rounded border duration-200 outline-none hover:shadow-md focus-visible:ring-[3px]',
          props.size === 'sm' && 'w-16',
          props.size === 'md' && 'w-42',
          props.size === 'lg' && 'h-48 lg:h-68',
          props.class,
        )
      "
    >
      <!-- Vehicle image / type icon -->
      <VehicleAvatar
        :image="vehicle.vehicleData.image"
        :type="vehicle.vehicleData.type.code"
        hover-effect
        class="relative h-3/4 overflow-hidden rounded-b-none"
      />

      <!-- text -->
      <div class="flex h-fit gap-2 p-2 md:p-4">
        <div class="flex flex-1 flex-col items-center justify-center truncate overflow-hidden">
          <div class="relative flex w-full items-center justify-between">
            <Label class="text-foreground block w-full truncate text-base leading-tight">
              {{ vehicle.vehicleData.name }}
            </Label>
          </div>
          <span
            v-if="vehicle.vehicleData.make && vehicle.vehicleData.model"
            class="text-muted-foreground w-full truncate text-sm leading-tight"
          >
            {{ vehicle.vehicleData.make }} • {{ vehicle.vehicleData.model }}
          </span>
        </div>
        <div class="flex items-start gap-1">
          <UBadge v-if="vehicle.isOwnerUser" variant="soft" color="neutral" :icon="AppIcons.user"> Private</UBadge>
          <UBadge v-else variant="subtle" :icon="AppIcons.users"> {{ vehicle.group?.name }}</UBadge>
        </div>
      </div>
    </RouterLink>
  </nav>
  <UEmpty
    v-else
    title="No Vehicles available"
    description="Create your first vehicle to get started!"
    :actions="[{ label: 'Create Vehicle', onClick: openCreateVehicleModal }]"
  />
</template>
