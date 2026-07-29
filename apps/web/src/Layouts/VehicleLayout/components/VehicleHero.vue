<script setup lang="ts">
import { computed } from "vue";

import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle";
import { formatNumber } from "@/lib/utils.ts";
import VehicleAvatar from "@/components/vehicles/VehicleAvatar.vue";
import VehicleControls from "@/Layouts/VehicleLayout/components/VehicleControls.vue";
import CopyableBadge from "@/components/ui/CopyableBadge.vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import Icon from "@/components/icons/Icon.vue";

const { currentVehicle, isVehicleOwner } = useCurrentVehicle();

const vehicleData = computed(() => currentVehicle.value?.vehicleData);

const specLine = computed(() => {
  if (!vehicleData.value) return "";
  const { year, make, model } = vehicleData.value;
  return [year, make, model].filter(Boolean).join(" · ");
});

const odometer = computed(() => {
  const data = vehicleData.value?.odometerData;
  if (!data || data.value == null) return null;
  return { value: formatNumber(data.value, { maximumFractionDigits: 0 }), unit: data.unit };
});

const isMobile = useIsMobile();
</script>

<template>
  <section
    data-testid="vehicle-hero"
    class="relative flex min-h-75 flex-col justify-end overflow-hidden lg:min-h-82.5"
  >
    <VehicleAvatar
      :image="vehicleData?.image"
      :type="vehicleData?.type.code"
      class="absolute inset-0 rounded-none"
    />
    <div aria-hidden="true" class="hero-scrim absolute inset-0" />

    <!--
      Top overlay — desktop only. On mobile MobileHeader already owns the back
      affordance and the controls menu; repeating them here would stack two
      headers over the same photo.
    -->
    <div class="absolute inset-x-0 top-0">
      <UContainer class="flex items-center gap-4 py-4! justify-between">
        <UButton
          color="neutral"
          variant="ghost"
          to="/dashboard"
          square
          class="bg-ash-50/60 hover:bg-ash-50/75 dark:bg-ash-950/60 dark:hover:bg-ash-950/75 text-highlighted border-default border backdrop-blur-md"
        >
          <Icon name="chevronLeft" class="h-4 w-4" />
          <span class="sr-only">Back to dashboard</span>
        </UButton>

        <!--
          This chip is the only thing over the top of the photo, so it carries
          its own legibility instead of a scrim doing it for the whole frame.
          The blur is the part that adapts: it flattens whatever detail is
          behind the label, which is what actually makes overlaid text hard to
          read. The 60% fill is only the floor under it, and it is the page
          colour in both modes, so `text-highlighted` reads on either.
        -->
        <VehicleControls
          v-if="isVehicleOwner"
          trigger-class="bg-ash-50/60 hover:bg-ash-50/75 dark:bg-ash-950/60 dark:hover:bg-ash-950/75 text-highlighted border-default ml-auto border backdrop-blur-md"
        />
      </UContainer>
    </div>

    <!--
      Identity block. Kept in normal flow rather than absolutely positioned, so
      a long name or a wrapped spec line grows the hero instead of spilling out
      of it. The generous top padding keeps it clear of the overlay above when
      the section is at its minimum height.
    -->
    <UContainer class="relative pb-2!">
      <div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
        <div class="flex min-w-0 flex-col items-start gap-2.5">
          <CopyableBadge
            v-if="vehicleData?.licensePlate"
            tone="solid"
            label="License plate"
            :value="vehicleData.licensePlate"
          />

          <h1
            data-testid="vehicle-name"
            class="hero-text-glow text-highlighted text-3xl leading-none font-semibold tracking-tight wrap-break-word lg:text-4xl"
          >
            {{ vehicleData?.name || "Unnamed Vehicle" }}
          </h1>

          <p v-if="specLine" class="hero-text-glow text-toned text-sm wrap-break-word lg:text-base">
            {{ specLine }}
          </p>
        </div>

        <!--
          The mono ledger.
          to be added:
          - lifetime avg consumption
          - next service ?
          - insurance ?

        -->
        <dl
          v-if="(odometer || vehicleData?.vin) && !isMobile"
          class="hero-text-glow flex shrink-0 flex-wrap items-end gap-x-8 gap-y-3"
        >
          <div v-if="odometer" class="flex flex-col gap-1.5">
            <dt class="mono-label text-muted">Odometer</dt>
            <dd class="mono-data flex items-baseline gap-1.5 text-lg leading-none">
              {{ odometer.value }}
              <span class="text-muted text-sm">{{ odometer.unit }}</span>
            </dd>
          </div>
        </dl>
      </div>
    </UContainer>
  </section>
</template>
