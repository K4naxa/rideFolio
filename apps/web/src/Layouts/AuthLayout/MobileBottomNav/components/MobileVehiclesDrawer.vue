<script setup lang="ts">
import { Drawer, DrawerContent, DrawerTrigger } from "@/components/ui/drawer";
import DrawerHeader from "../../../../components/ui/drawer/DrawerHeader.vue";
import Icon from "@/components/icons/Icon.vue";
import DrawerDescription from "../../../../components/ui/drawer/DrawerDescription.vue";
import DrawerTitle from "../../../../components/ui/drawer/DrawerTitle.vue";
import { computed, ref } from "vue";
import { Button } from "@/components/ui/button";
import { useModalStore } from "@/stores/modal.ts";
import { useToast } from "@nuxt/ui/composables";
import { useCurrentUser } from "@/lib/composables/useCurrentUser.ts";
import { cn } from "@/lib/utils.ts";
import Skeleton from "../../../../components/ui/skeleton/Skeleton.vue";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import VehicleItem from "@/components/vehicles/VehicleItem.vue";
import { useVehiclesAll } from "@/lib/queries/vehicles/vehicle-queries.ts";
import { useRoute } from "vue-router";
import { AppIcons } from "@/assets/AppIcons.ts";

const { data: vehicles, isLoading, isError } = useVehiclesAll();
const {
  user,
  canCreateVehicle,
  entitlements,
  usersOwnVehicles,
  sharedVehicles,
  sharedVehiclesCount,
  ownVehiclesCount,
} = useCurrentUser();

const route = useRoute();
const modalStore = useModalStore();
const toast = useToast();
const isOpen = ref(false);

function handleCreateVehicleClick() {
  if (!canCreateVehicle.value) {
    toast.add({
      title: "Vehicle Limit Reached",
      description: "Please upgrade your plan to add more vehicles.",
      color: "warning",
      icon: AppIcons.alert,
    });

    return;
  }
  modalStore.onOpen("createVehicle");
  isOpen.value = false;
}

const isVehiclePage = computed(() =>
  route.matched.some((route) => route.name === "vehicle-layout"),
);
</script>

<template>
  <UDrawer
    handleOnly
    v-model:open="isOpen"
    title="Garage"
    :ui="{ footer: 'border-t -mx-4 px-4 pt-4' }"
  >
    <UButton
      variant="link"
      color="neutral"
      activeColor="primary"
      :active="isVehiclePage"
      class="flex h-fit flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-[0.625rem] font-medium tracking-wide transition-colors duration-100"
    >
      <AppMonoLabel :class="isVehiclePage ? 'text-brand' : ''">Garage</AppMonoLabel>
    </UButton>

    <template #actions>
      <AppMonoLabel>
        {{ ownVehiclesCount }} vehicles · {{ sharedVehiclesCount }} shared
      </AppMonoLabel>
    </template>

    <template #body>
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
      <Empty v-else-if="!vehicles || vehicles.length === 0">
        <EmptyHeader>
          <EmptyMedia variant="icon" class="bg-primary/10 text-brand size-12">
            <Icon name="car" />
          </EmptyMedia>
          <EmptyTitle>No vehicles found</EmptyTitle>
          <EmptyDescription>
            Add your first vehicle to start tracking refills, maintenance, and more.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button v-if="canCreateVehicle" class="mt-1" @click="handleCreateVehicleClick">
            <Icon name="plus" class="size-4" />
            Add your first vehicle
          </Button>
          <p v-else class="text-muted-foreground text-xs">
            You've reached your vehicle limit. Upgrade your plan to get started.
          </p>
        </EmptyContent>
      </Empty>

      <!-- Vehicle list -->
      <div v-else>
        <section v-if="ownVehiclesCount > 0">
          <section-header>Yours</section-header>
          <ul>
            <RouterLink
              v-for="vehicle in usersOwnVehicles"
              :key="vehicle.vehicleData.id"
              :to="`/vehicles/${vehicle.vehicleData.id}`"
              @click="isOpen = false"
            >
              <VehicleItem :vehicle="vehicle.vehicleData" />
            </RouterLink>
          </ul>
        </section>

        <section v-if="sharedVehicles.length > 0" class="mt-6">
          <section-header>Shared with you</section-header>
          <RouterLink
            v-for="vehicle in sharedVehicles"
            :key="vehicle.vehicleData.id"
            :to="`/vehicles/${vehicle.vehicleData.id}`"
            @click="isOpen = false"
          >
            <VehicleItem :vehicle="vehicle.vehicleData" />
          </RouterLink>
        </section>
      </div>
    </template>

    <template #footer>
      <UButton
        variant="solid"
        :label="canCreateVehicle ? 'Add a vehicle' : 'Vehicle limit reached'"
        :icon="canCreateVehicle ? 'i-lucide-plus' : 'i-lucide-alert-circle'"
        :disabled="!canCreateVehicle"
        class="justify-center"
        color="primary"
        size="xl"
      />
      <AppMonoLabel class="text-center">
        {{ user?.subscriptionPlan.name }} · {{ entitlements?.usedVehicles }} of
        {{ entitlements?.maxVehicles }} own vehicles used
      </AppMonoLabel>
    </template>
  </UDrawer>
</template>

<style scoped></style>
