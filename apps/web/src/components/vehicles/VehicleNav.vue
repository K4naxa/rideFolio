<script setup lang="ts">
import { useVehiclesAll } from "@/lib/queries/vehicles/vehicle-queries";
import { useCurrentUser } from "@/lib/composables/useCurrentUser";
import { useModalStore } from "@/stores/modal";
import VehicleItem from "@/components/vehicles/VehicleItem.vue";
import Icon from "@/components/icons/Icon.vue";
import Skeleton from "@/components/ui/skeleton/Skeleton.vue";
import Button from "@/components/ui/button/Button.vue";
import { toast } from "vue-sonner";

const emit = defineEmits<{
  navigate: [];
}>();

const { data: vehicles, isLoading, isError } = useVehiclesAll();
const { canCreateVehicle, currentUser } = useCurrentUser();
const modalStore = useModalStore();

function handleCreateVehicleClick() {
  if (!canCreateVehicle.value) {
    toast.error("Vehicle Limit Reached", {
      description: "Please upgrade your plan to add more vehicles.",
      action: { label: "Upgrade", onClick: () => {} },
    });
    return;
  }
  modalStore.onOpen("createVehicle");
  emit("navigate");
}

function handleVehicleClick() {
  emit("navigate");
}

const vehicleLimitText = () => {
  if (!currentUser.value) return "";
  const max = currentUser.value.subscriptionPlan.maxVehicles;
  if (max === -1) return "";
  return `${currentUser.value.usedVehicles} / ${max} vehicles`;
};
</script>

<template>
  <!-- Header with create action -->
  <div class="flex items-center justify-between px-3 pb-2">
    <div>
      <h2 class="text-foreground text-lg font-semibold">Your Vehicles</h2>
      <p class="text-muted-foreground text-sm">Navigate to a vehicle page</p>
    </div>
    <button
      :class="[
        'flex size-9 items-center justify-center rounded-lg transition-colors',
        canCreateVehicle
          ? 'bg-primary text-primary-foreground active:opacity-80'
          : 'bg-muted text-muted-foreground cursor-not-allowed',
      ]"
      :aria-label="canCreateVehicle ? 'Add vehicle' : 'Vehicle limit reached'"
      @click="handleCreateVehicleClick"
    >
      <Icon name="plus" class="size-5" />
    </button>
  </div>

  <!-- Vehicle limit indicator -->
  <div
    v-if="currentUser && currentUser.subscriptionPlan.maxVehicles !== -1"
    class="mx-3 mb-3 flex items-center gap-2 rounded-lg px-3 py-2"
    :class="canCreateVehicle ? 'bg-muted/50' : 'bg-destructive/10'"
  >
    <Icon
      :name="canCreateVehicle ? 'carFront' : 'alert'"
      :class="['size-4 shrink-0', canCreateVehicle ? 'text-muted-foreground' : 'text-destructive']"
    />
    <span
      :class="['text-xs font-medium', canCreateVehicle ? 'text-muted-foreground' : 'text-destructive']"
    >
      {{ vehicleLimitText() }}
      <template v-if="!canCreateVehicle"> &mdash; upgrade to add more</template>
    </span>
  </div>

  <!-- Loading state -->
  <div v-if="isLoading" class="flex flex-col gap-2 px-2 pb-5">
    <div v-for="i in 3" :key="i" class="flex items-center gap-4 rounded p-1">
      <Skeleton class="aspect-video h-16 w-fit shrink-0 rounded-sm" />
      <div class="flex-1">
        <Skeleton class="mb-2 h-4 w-28 rounded" />
        <Skeleton class="h-3 w-40 rounded" />
      </div>
    </div>
  </div>

  <!-- Error state -->
  <div v-else-if="isError" class="flex flex-col items-center gap-3 px-6 py-10 text-center">
    <div class="bg-destructive/10 flex size-12 items-center justify-center rounded-full">
      <Icon name="alert" class="text-destructive size-6" />
    </div>
    <div>
      <p class="text-foreground font-medium">Couldn't load vehicles</p>
      <p class="text-muted-foreground mt-1 text-sm">
        Something went wrong. Pull down to refresh or try again later.
      </p>
    </div>
  </div>

  <!-- Empty state -->
  <div
    v-else-if="!vehicles || vehicles.length === 0"
    class="flex flex-col items-center gap-4 px-6 py-10 text-center"
  >
    <div class="bg-primary/10 flex size-14 items-center justify-center rounded-2xl">
      <Icon name="carFront" class="text-primary size-7" />
    </div>
    <div>
      <p class="text-foreground text-base font-semibold">No vehicles yet</p>
      <p class="text-muted-foreground mt-1 text-sm leading-relaxed">
        Add your first vehicle to start tracking refills, maintenance, and more.
      </p>
    </div>
    <Button
      v-if="canCreateVehicle"
      size="sm"
      class="mt-1"
      @click="handleCreateVehicleClick"
    >
      <Icon name="plus" class="size-4" />
      Add your first vehicle
    </Button>
    <p v-else class="text-muted-foreground text-xs">
      You've reached your vehicle limit. Upgrade your plan to get started.
    </p>
  </div>

  <!-- Vehicle list -->
  <div
    v-else
    class="scrollbar-none flex max-h-[60vh] flex-col gap-1 overflow-y-auto overscroll-contain px-2 pb-5"
  >
    <RouterLink
      v-for="vehicle in vehicles"
      :key="vehicle.vehicleData.id"
      :to="`/vehicles/${vehicle.vehicleData.id}`"
      @click="handleVehicleClick"
    >
      <VehicleItem :vehicle="vehicle.vehicleData" />
    </RouterLink>
  </div>
</template>