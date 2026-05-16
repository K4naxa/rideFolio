<script setup lang="ts">
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle";

import VehicleAvatar from "@/components/vehicles/VehicleAvatar.vue";
import VehicleControls from "@/Layouts/VehicleLayout/components/VehicleControls.vue";
import ScrollableNav from "@/components/ui/ScrollableNav.vue";
import { computed } from "vue";

const { currentVehicle, isVehicleOwner } = useCurrentVehicle();

const shouldRenderDetails = computed(() => {
  if (!currentVehicle.value) return;
  const { vehicleData } = currentVehicle.value;
  return vehicleData.make || vehicleData.model || vehicleData.year || vehicleData.licensePlate || vehicleData.vin;
});
</script>

<template>
  <div class="w-full" data-testid="vehicle-hero">
    <div class="relative h-60 overflow-hidden">
      <VehicleAvatar
        :image="currentVehicle?.vehicleData.image"
        :type="currentVehicle?.vehicleData.type.code"
        class="absolute inset-0 h-60 w-full rounded-none"
      />
      <div class="absolute inset-0 lg:bg-black/30" />
    </div>

    <div class="relative z-10 -mt-14">
      <UContainer class="py-0!">
        <div class="flex w-full gap-8">
          <VehicleAvatar
            :image="currentVehicle?.vehicleData.image"
            :type="currentVehicle?.vehicleData.type.code"
            class="hidden aspect-video h-28 w-fit shrink-0 shadow-md shadow-black/30 lg:block"
          />

          <div class="grid w-full grid-cols-1 grid-rows-[3.5rem_1fr]">
            <!-- Name -->
            <div class="flex w-full place-items-end justify-between gap-4 text-white text-shadow-md">
              <h1 data-testid="vehicle-name" class="truncate text-3xl leading-tight text-inherit">
                {{ currentVehicle?.vehicleData.name || "Unnamed Vehicle" }}
              </h1>

              <div class="hidden md:block">
                <VehicleControls v-if="isVehicleOwner" />
              </div>
            </div>

            <!-- Details -->
            <ScrollableNav
              v-if="shouldRenderDetails"
              class="mt-2 flex shrink-0 gap-x-4 gap-y-1 overflow-hidden lg:gap-x-6"
            >
              <!-- Make -->
              <span
                v-if="currentVehicle?.vehicleData.make"
                class="text-muted-foreground flex shrink-0 items-center gap-2 text-base"
              >
                Make:
                <UBadge variant="soft" size="lg" color="neutral">
                  {{ currentVehicle?.vehicleData.make }}
                </UBadge>
              </span>

              <span
                v-if="currentVehicle?.vehicleData.model"
                class="text-muted-foreground flex shrink-0 items-center gap-2 text-base"
              >
                Model:
                <UBadge variant="soft" size="lg" color="neutral">
                  {{ currentVehicle?.vehicleData.model }}
                </UBadge>
              </span>

              <span
                v-if="currentVehicle?.vehicleData.year"
                class="text-muted-foreground flex shrink-0 items-center gap-2 text-base"
              >
                Year:
                <UBadge variant="soft" size="lg" color="neutral">
                  {{ currentVehicle?.vehicleData.year }}
                </UBadge>
              </span>

              <span
                v-if="currentVehicle?.vehicleData.licensePlate"
                class="text-muted-foreground flex shrink-0 items-center gap-2 text-base"
              >
                License:
                <UBadge variant="soft" size="lg" color="neutral">
                  {{ currentVehicle?.vehicleData.licensePlate }}
                </UBadge>
              </span>

              <span
                v-if="currentVehicle?.vehicleData.vin"
                class="text-muted-foreground flex items-center gap-2 text-base"
              >
                VIN:
                <UBadge variant="soft" size="lg" color="neutral">
                  {{ currentVehicle?.vehicleData.vin }}
                </UBadge>
              </span>
            </ScrollableNav>
          </div>
        </div>
      </UContainer>
    </div>
  </div>
</template>
