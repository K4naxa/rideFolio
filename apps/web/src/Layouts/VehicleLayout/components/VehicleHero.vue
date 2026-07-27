<script setup lang="ts">
/**
 * VehicleHero — the vehicle's identity banner.
 *
 * Follows canvas 2a ("Dossier + full-bleed hero") from the Claude Design
 * project. The photo *is* the hero now: one full-bleed image, an ink scrim,
 * and the vehicle's identity written over the bottom of it. The inset
 * thumbnail that used to overlap the banner is gone — it showed the same
 * picture a second time, smaller.
 *
 * The row of make/model/year/license/VIN badges is gone too. Canvas 2a splits
 * that ledger three ways: the plate becomes the identity anchor (a bone chip
 * above the name), the readable spec collapses into one subtitle line, and the
 * mono data — odometer, VIN — moves to a cluster on the right. The complete
 * record still lives in the vehicle details dialog.
 *
 * WHY THIS FILE AVOIDS THEME TOKENS
 * Everything inside the scrim sits on ink in *both* light and dark mode, so
 * the text uses the static ramp (`text-white`, `text-ash-300`, `text-ash-400`)
 * rather than `text-default` / `text-muted`, which flip to near-black in light
 * mode and would disappear against the scrim.
 */
import { computed } from "vue";
import { RouterLink } from "vue-router";

import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle";
import { formatNumber } from "@/lib/utils.ts";
import VehicleAvatar from "@/components/vehicles/VehicleAvatar.vue";
import VehicleControls from "@/Layouts/VehicleLayout/components/VehicleControls.vue";
import CopyableBadge from "@/components/ui/CopyableBadge.vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";

const { currentVehicle, isVehicleOwner } = useCurrentVehicle();

const vehicleData = computed(() => currentVehicle.value?.vehicleData);

/**
 * Canvas 2a's hero scrim. Literal ink (#11100F) rather than a surface token —
 * it darkens a photograph, so it must not follow the light/dark surface. The
 * middle stop stays near-transparent so the picture is still the subject.
 */
const SCRIM =
  "linear-gradient(180deg, rgba(17,16,15,0.55) 0%, rgba(17,16,15,0.05) 40%, rgba(17,16,15,0.95) 100%)";

/**
 * The design's one-line spec: "2018 · Volvo · V60". Missing pieces drop out
 * rather than leaving a dangling separator, so a half-filled vehicle still
 * reads as a sentence instead of a form with holes in it.
 */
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
    <div aria-hidden="true" class="absolute inset-0" :style="{ backgroundImage: SCRIM }" />

    <!--
      Top overlay — desktop only. On mobile MobileHeader already owns the back
      affordance and the controls menu; repeating them here would stack two
      headers over the same photo.
    -->
    <div class="absolute inset-x-0 top-0 hidden md:block">
      <UContainer class="flex items-center justify-between gap-4 py-4!">
        <nav
          aria-label="Breadcrumb"
          class="flex min-w-0 items-center gap-2 font-mono text-xs font-medium tracking-wider uppercase"
        >
          <RouterLink
            to="/dashboard"
            class="text-ash-300 shrink-0 transition-colors hover:text-white"
          >
            Vehicles
          </RouterLink>
          <span aria-hidden="true" class="text-ash-400 shrink-0">/</span>
          <span aria-current="page" class="truncate text-white">
            {{ vehicleData?.name || "Unnamed Vehicle" }}
          </span>
        </nav>

        <VehicleControls
          v-if="isVehicleOwner"
          trigger-class="bg-ash-950/60 border border-white/15 text-white backdrop-blur-sm hover:bg-ash-950/80"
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
            class="truncate text-3xl leading-none font-semibold tracking-tight text-white lg:text-4xl"
          >
            {{ vehicleData?.name || "Unnamed Vehicle" }}
          </h1>

          <p v-if="specLine" class="text-ash-300 truncate text-sm lg:text-base">{{ specLine }}</p>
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
          class="flex shrink-0 flex-wrap items-end gap-x-8 gap-y-3"
        >
          <div v-if="odometer" class="flex flex-col gap-1.5">
            <dt
              class="text-ash-400 text-2xs font-mono leading-none font-medium tracking-widest uppercase"
            >
              Odometer
            </dt>
            <dd
              class="flex items-baseline gap-1.5 font-mono text-lg leading-none font-medium tabular-nums text-white"
            >
              {{ odometer.value }}
              <span class="text-ash-300 text-sm">{{ odometer.unit }}</span>
            </dd>
          </div>
        </dl>
      </div>
    </UContainer>
  </section>
</template>
