<script lang="ts" setup>
import Icon from "@/components/icons/Icon.vue";
import Spinner from "@/components/ui/spinner/Spinner.vue";
import { useEntitlements } from "@/lib/composables/useEntitlements";
import { useUser } from "@/lib/queries/user/user-queries";
import { useModalStore } from "@/stores/modal";
import { useRouter } from "vue-router";
import { cn } from "@/lib/utils.ts";

const { data: user, isLoading: isLoadingUser } = useUser();
const { entitlements } = useEntitlements();
const modalStore = useModalStore();
const router = useRouter();

/*
  This lives inside the settings modal. The vehicle form is a route now, so the
  modal has to be dismissed on the way out — otherwise it stays open behind the
  form the user just navigated to.
*/
function openCreateVehicle() {
  modalStore.onClose();
  void router.push({ name: "VehicleNew" });
}
</script>
<template>
  <section v-if="isLoadingUser || !user || !entitlements" class="grid flex-1 place-items-center">
    <Spinner class="size-20" />
  </section>
  <section v-else-if="user" class="flex flex-1 flex-col gap-4">
    <header>
      <h3>Vehicle slots</h3>
      <p v-if="entitlements.maxVehicles > 0" class="text-muted-foreground mt-0.5 text-sm">
        {{ entitlements.maxVehicles - entitlements.usedVehicles }} slots left in your plan
      </p>
      <p v-else class="text-muted-foreground mt-0.5 text-sm">You have unlimited vehicle slots in your plan</p>
    </header>

    <!-- Unlimited Vehicles -->
    <section v-if="entitlements.maxVehicles === -1" class="flex flex-wrap gap-3">
      <div
        v-for="index in entitlements?.usedVehicles"
        :key="`inactive-${index}`"
        :class="
          cn(
            'flex aspect-square min-h-0 items-center justify-center rounded',
            'border-2 p-3 lg:p-4',
            'border-primary border-dashed',
          )
        "
        @click="openCreateVehicle"
      >
        <Icon name="car" class="stroke-primary size-6 transition-all duration-200 lg:size-8" />
      </div>

      <button
        :class="
          cn(
            'flex aspect-square min-h-0 items-center justify-center rounded',
            'border-2 p-3 lg:p-4',
            'border-muted-foreground/50 border-dashed',
            'hover:border-primary hover:bg-primary/5 group cursor-pointer transition-all duration-200',
          )
        "
        @click="openCreateVehicle"
      >
        <Icon
          name="car"
          class="stroke-muted-foreground/50 size-6 transition-all duration-200 group-hover:hidden lg:size-8"
        />
        <Icon
          name="plus"
          class="stroke-primary hidden size-6 transition-all duration-200 group-hover:block lg:size-8"
        />
      </button>
    </section>

    <!-- Normal Max vehicles-->
    <section v-else :class="cn('flex flex-wrap gap-3')">
      <!-- Active vehicle slots -->
      <div
        v-for="index in entitlements.maxVehicles"
        :key="`active-${index}`"
        :class="
          cn(
            'flex aspect-square min-h-0 items-center justify-center rounded',
            'border-2 p-3 lg:p-4',
            'border-primary bg-primary/5 border-solid',
          )
        "
      >
        <Icon name="car" class="stroke-primary size-6 lg:size-8" />
      </div>

      <!-- Inactive vehicle slots -->
      <div
        v-for="index in (entitlements.maxVehicles ?? 0) - (entitlements.usedVehicles ?? 0)"
        :key="`inactive-${index}`"
        :class="
          cn(
            'flex aspect-square min-h-0 items-center justify-center rounded',
            'border-2 p-3 lg:p-4',
            'border-muted-foreground/50 border-dashed',
            'hover:border-primary hover:bg-primary/5 group cursor-pointer transition-all duration-200',
          )
        "
        @click="openCreateVehicle"
      >
        <Icon
          name="car"
          class="stroke-muted-foreground/50 size-6 transition-all duration-200 group-hover:hidden lg:size-8"
        />
        <Icon
          name="plus"
          class="stroke-primary hidden size-6 transition-all duration-200 group-hover:block lg:size-8"
        />
      </div>
    </section>
  </section>
</template>
