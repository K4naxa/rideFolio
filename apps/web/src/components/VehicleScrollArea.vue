<script setup lang="ts">
import { useTemplateRef } from "vue";
import { useScrollShadow } from "@nuxt/ui/composables";

import { useRouter } from "vue-router";
import { useVehicles } from "@/lib/queries/vehicles/vehicle-queries";
import VehicleAvatar from "@/components/vehicles/VehicleAvatar.vue";
import { cn } from "@/lib/utils.ts";
import { AppIcons } from "@/assets/AppIcons.ts";
import { useEntitlements } from "@/lib/composables/useEntitlements";
import { useVehicleOwnership } from "@/lib/composables/useVehicleOwnership";

const { data: vehicles } = useVehicles();
const { isOwnedByCurrentUser } = useVehicleOwnership();
const router = useRouter();
const openCreateVehicleModal = () => {
  void router.push({ name: "VehicleNew" });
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
  return [data.year, data.make, data.model].filter(Boolean).join("  ");
}

const { canCreateVehicle } = useEntitlements();
</script>

<template>
  <nav
    ref="wrapper"
    v-if="vehicles?.length"
    class="-mx-4 scrollbar-macos flex items-start gap-4 overflow-x-auto px-4 py-1 sm:-mx-6 sm:px-6 md:gap-6"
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
          'group relative isolate -mx-2 flex shrink-0 cursor-pointer flex-col rounded-2xl border-default p-2 outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50',
          'before:absolute before:inset-0 before:-z-10 before:scale-90 before:rounded-2xl before:bg-muted before:opacity-0 before:transition before:duration-200 before:ease-out hover:before:scale-100 hover:before:opacity-100 motion-reduce:before:scale-100',
          props.size === 'sm' && 'w-40',
          props.size === 'md' && 'w-56',
          props.size === 'lg' && 'w-64 sm:w-75',
          props.class,
        )
      "
    >
      <div class="relative flex aspect-video shrink-0 overflow-hidden rounded-2xl">
        <VehicleAvatar
          :image="vehicle.image"
          :type="vehicle.type.code"
          hover-effect
          class="absolute inset-0 rounded-none"
        />

        <div class="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <UBadge v-if="vehicle.licensePlate" class="glass-chip">
            {{ vehicle.licensePlate }}
          </UBadge>
          <UBadge
            v-if="isOwnedByCurrentUser(vehicle)"
            :icon="AppIcons.user"
            class="ml-auto glass-chip"
            aria-label="Private vehicle"
          />
          <UBadge v-else :icon="AppIcons.users" class="ml-auto truncate glass-chip">
            {{ vehicle.sharedVia?.name }}
          </UBadge>
        </div>
      </div>

      <div class="relative flex flex-col gap-1 p-1.5">
        <span class="truncate leading-tight font-semibold">
          {{ vehicle.name }}
        </span>
        <span v-if="specLine(vehicle)" class="truncate font-mono text-xs leading-none text-toned">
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
          'mt-2 flex aspect-video shrink-0 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-default text-dimmed shadow-none transition-colors outline-none hover:border-accented hover:bg-muted hover:text-default focus-visible:ring-[3px] focus-visible:ring-primary/50 disabled:cursor-not-allowed',
          props.size === 'sm' && 'w-40',
          props.size === 'md' && 'w-56',
          props.size === 'lg' && 'w-60 sm:w-72',
        )
      "
      @click="openCreateVehicleModal"
    >
      <template v-if="canCreateVehicle">
        <UIcon name="i-lucide-plus" class="size-7" /> <span class="text-sm text-inherit">Add vehicle</span>
      </template>
      <section v-else>
        <UIcon name="i-lucide-lock" class="mx-auto mb-2 size-5" />
        <span class="text-sm leading-0.5 text-muted">Upgrade to create more vehicles</span>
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
