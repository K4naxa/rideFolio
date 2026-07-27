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
 * HOW THE SCRIM AND THE TEXT STAY IN STEP
 * The scrim is not ink — it is `--ui-bg` at varying alpha (see `hero-scrim` in
 * main.css). Ink on the dark page, paper on the light one. That is the rule
 * the LightTheme canvas is really following: the veil carries the mode's
 * ground, so the identity written over it is the mode's ink.
 *
 * Which means everything below uses ordinary theme tokens — `text-highlighted`
 * / `text-toned` / `text-muted` — and lands on the canvas's exact values in
 * both modes. An earlier revision used the static ramp (`text-white`,
 * `text-ash-300`) because the scrim was hard-coded ink; with a themed scrim
 * that ramp is what breaks, washing near-white text onto a paper wash.
 *
 * HOW LITTLE OF THE PHOTO THIS COSTS
 * Legibility is spread across three weak layers rather than one strong one,
 * because a single layer strong enough to work alone hides the picture:
 *
 *   1. `hero-scrim` — eased, bottom-only, invisible for the top half.
 *   2. `hero-text-glow` — a --ui-bg halo on the identity text, so the scrim
 *      underneath it does not have to reach full strength.
 *   3. the controls trigger's own `backdrop-blur` — what fights letterforms is
 *      detail under them, not average brightness, so blurring the few hundred
 *      pixels behind that one chip does more for it than darkening the entire
 *      top of the frame did. It is also why there is no top scrim any more:
 *      that veil existed to protect a single button, and on mobile — where
 *      MobileHeader owns the controls and nothing sits over the photo at all —
 *      it was covering half the image to protect nothing.
 */
import { computed } from "vue";

import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle";
import { formatNumber } from "@/lib/utils.ts";
import VehicleAvatar from "@/components/vehicles/VehicleAvatar.vue";
import VehicleControls from "@/Layouts/VehicleLayout/components/VehicleControls.vue";
import CopyableBadge from "@/components/ui/CopyableBadge.vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";

const { currentVehicle, isVehicleOwner } = useCurrentVehicle();

const vehicleData = computed(() => currentVehicle.value?.vehicleData);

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
    <div aria-hidden="true" class="hero-scrim absolute inset-0" />

    <!--
      Top overlay — desktop only. On mobile MobileHeader already owns the back
      affordance and the controls menu; repeating them here would stack two
      headers over the same photo.
    -->
    <div class="absolute inset-x-0 top-0 hidden lg:block">
      <UContainer class="flex items-center justify-between gap-4 py-4!">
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
