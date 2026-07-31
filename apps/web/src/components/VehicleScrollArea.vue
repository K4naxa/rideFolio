<script setup lang="ts">
import { useTemplateRef } from "vue";
import { useScrollShadow } from "@nuxt/ui/composables";

import { useModalStore } from "@/stores/modal";
import { useVehicles } from "@/lib/queries/vehicles/vehicle-queries";
import VehicleAvatar from "@/components/vehicles/VehicleAvatar.vue";
import { cn } from "@/lib/utils.ts";
import { AppIcons } from "@/assets/AppIcons.ts";
import { useEntitlements } from "@/lib/composables/useEntitlements";
import { useVehicleOwnership } from "@/lib/composables/useVehicleOwnership";

const { data: vehicles } = useVehicles();
const { isOwnedByCurrentUser } = useVehicleOwnership();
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

function specLine(data: { year?: number | null; make?: string | null; model?: string | null }) {
  return [data.year, data.make, data.model].filter(Boolean).join(" · ");
}

const GLASS_CHIP =
  "bg-ash-50/60 dark:bg-ash-950/60 text-highlighted border-default border backdrop-blur-md";

const { canCreateVehicle } = useEntitlements();
</script>

<template>
  <nav
    ref="wrapper"
    v-if="vehicles?.length"
    class="scrollbar-macos -mx-4 flex gap-4 overflow-x-auto px-4 py-1 sm:-mx-6 sm:px-6 md:gap-6"
    :style="style"
  >
    <!--
      The card *is* the photo. Everything readable sits on the same scrim the
      hero uses, which fades to the page colour at the bottom edge — so the name
      and spec line stay legible over a bright engine bay or a night shot alike,
      in either theme, without dimming the picture itself.
    -->
    <RouterLink
      :to="'/vehicles/' + vehicle.id"
      v-for="vehicle in vehicles"
      :key="vehicle.id"
      :class="
        cn(
          'group border-default focus-visible:ring-ring/50 relative flex  shrink-0 cursor-pointer flex-col justify-end overflow-hidden rounded-2xl border transition-shadow duration-200 outline-none hover:shadow-md focus-visible:ring-[3px] aspect-video',
          props.size === 'sm' && 'w-40',
          props.size === 'md' && 'w-56',
          props.size === 'lg' && 'w-64 sm:w-75',
          props.class,
        )
      "
    >
      <VehicleAvatar
        :image="vehicle.image"
        :type="vehicle.type.code"
        hover-effect
        class="absolute inset-0 rounded-none"
      />
      <div aria-hidden="true" class="hero-scrim absolute inset-0" />

      <div class="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
        <UBadge v-if="vehicle.licensePlate" :class="GLASS_CHIP">
          {{ vehicle.licensePlate }}
        </UBadge>
        <UBadge
          v-if="isOwnedByCurrentUser(vehicle)"
          :icon="AppIcons.user"
          :class="cn('ml-auto', GLASS_CHIP)"
          aria-label="Private vehicle"
        />
        <UBadge v-else :icon="AppIcons.users" :class="cn('ml-auto truncate', GLASS_CHIP)">
          {{ vehicle.sharedVia?.name }}
        </UBadge>
      </div>

      <div class="relative flex flex-col gap-1 p-3">
        <span
          class="hero-text-glow text-highlighted truncate text-base leading-tight font-semibold"
        >
          {{ vehicle.name }}
        </span>
        <span
          v-if="specLine(vehicle)"
          class="hero-text-glow text-toned truncate font-mono text-xs leading-none"
        >
          {{ specLine(vehicle) }}
        </span>
      </div>
    </RouterLink>

    <!-- Trailing add tile — the scroller's own "one more vehicle" affordance. -->
    <button
      type="button"
      :disabled="!canCreateVehicle"
      :class="
        cn(
          'border-default text-dimmed disabled:cursor-not-allowed hover:border-accented hover:text-default focus-visible:ring-ring/50 flex aspect-3/2 shrink-0 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed transition-colors outline-none focus-visible:ring-[3px]',
          props.size === 'sm' && 'w-24',
          props.size === 'md' && 'w-32',
          props.size === 'lg' && 'w-36',
        )
      "
      @click="openCreateVehicleModal"
    >
      <section v-if="canCreateVehicle">
        <UIcon name="i-lucide-plus" class="size-5" /> <AppMonoLabel>Add</AppMonoLabel>
      </section>
      <section v-else>
        <UIcon name="i-lucide-lock" class="size-5 mx-auto mb-2" />
        <span class="muted text-sm leading-0.5">Upgrade to create more vehicles</span>
      </section>
    </button>
  </nav>
  <UEmpty
    v-else
    title="No Vehicles available"
    description="Create your first vehicle to get started!"
    :actions="[{ label: 'Create Vehicle', onClick: openCreateVehicleModal }]"
  />
</template>
