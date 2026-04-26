<script setup lang="ts">
import { useModalStore } from "@/stores/modal.ts";
import AppLogo from "../icons/AppLogo.vue";
import { useGroupsAll } from "@/lib/queries/groups/group-queries.ts";
import { useVehiclesAll } from "@/lib/queries/vehicles/vehicle-queries.ts";

import { toast } from "vue-sonner";
// import { capitalize, formatBytes } from "@/lib/utils.ts";
import { useCurrentUser } from "@/lib/composables/useCurrentUser.ts";
import NavUser from "@/components/app-sidebar/components/NavUser.vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { useAuth } from "@/lib/authClient.ts";
import SidebarCreateLogPopover from "@/components/app-sidebar/components/SidebarCreateLogPopover.vue";
import type { NavigationMenuItem } from "@nuxt/ui";
import { computed } from "vue";
import NotificationTrigger from "@/components/notifications/NotificationTrigger.vue";

const { isAdmin } = useAuth();

const { data: vehicles } = useVehiclesAll();

const { data: groups } = useGroupsAll();

const { canCreateVehicle, entitlements } = useCurrentUser();

const isMobile = useIsMobile();

const modalStore = useModalStore();
const handleCreateVehicleClick = () => {
  if (!canCreateVehicle.value) {
    toast.warning("Vehicle Limit Reached", {
      description: "Please upgrade your plan to add more vehicles.",
      // action: { label: "Upgrade", onClick: () => {} },
    });

    return;
  }
  modalStore.onOpen("createVehicle");
  close();
};

const handleCreateGroupClick = () => {
  modalStore.onOpen("group");
  close();
};
const vehicleItems = computed<NavigationMenuItem[]>(() => [
  {
    label: "Vehicles",
    icon: "i-lucide-car-front",
    defaultOpen: true,
    slot: "vehicles" as const,
    children: (vehicles.value ?? []).map((vehicle) => ({
      label: vehicle.vehicleData.name,
      to: "/vehicles/" + vehicle.vehicleData.id,
    })),
  },
]);

const groupItems = computed<NavigationMenuItem[]>(() => [
  {
    label: "Groups",
    icon: "i-lucide-users",
    defaultOpen: true,
    slot: "groups" as const,
    children: (groups.value ?? []).map((groups) => ({
      label: groups.name,
      to: "/groups/" + groups.id,
    })),
  },
]);

const items: NavigationMenuItem[][] = [
  [
    {
      label: "Dashboard",
      icon: "i-lucide-house",
      to: "/dashboard",
    },
    // {
    //   label: "Notes",
    //   icon: "i-lucide-sticky-note",
    //   to: "/notes",
    // },
    // {
    //   label: "To-dos",
    //   icon: "i-lucide-list-check",
    //   to: "/todos",
    // },
    {
      label: "Timeline",
      icon: "i-lucide-users",
      to: "/timeline",
    },
  ],
  [
    {
      label: "Feedback",
      icon: "i-lucide-message-circle",
      to: "https://github.com/nuxt-ui-templates/dashboard",
      target: "_blank",
    },
    {
      label: "Help & Support",
      icon: "i-lucide-info",
      to: "https://github.com/nuxt/ui",
      target: "_blank",
    },
  ],
];

const utilityItems = computed<NavigationMenuItem[]>(() => [
  {
    label: "Send Feedback",
    icon: "i-lucide-message-circle",
    onSelect: () => modalStore.onOpen("feedback"),
  },
  // {
  //   label: "Help & Support",
  //   icon: "i-lucide-life-buoy",
  //   to: "https://github.com/nuxt/ui",
  //   target: "_blank",
  // },
  ...(isAdmin.value ? [{ label: "Admin Controls", icon: "i-lucide-shield", to: "/admin" }] : []),
]);
</script>

<template>
  <UDashboardSidebar
    v-if="!isMobile"
    resizable
    :ui="{ root: 'min-w-72 md:min-w-none max-w-[85dwv] sm:max-w-none', footer: 'border-t border-default' }"
  >
    <template #header>
      <div class="flex w-full items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <AppLogo class="size-7" />
          <h1 class="text-lg font-medium">RideFolio</h1>
        </div>
        <NotificationTrigger />
      </div>
    </template>

    <template #default="{ collapsed }">
      <SidebarCreateLogPopover v-if="!isMobile" />

      <UNavigationMenu :collapsed="collapsed" :items="items[0]" orientation="vertical" />

      <UNavigationMenu :collapsed="collapsed" :items="vehicleItems" orientation="vertical">
        <template #vehicles-trailing>
          <UButton
            icon="i-lucide-plus"
            color="neutral"
            variant="ghost"
            size="xs"
            :aria-label="`Add vehicle (${entitlements?.usedVehicles ?? 0} / ${entitlements?.maxVehicles ?? '∞'})`"
            @click.stop="handleCreateVehicleClick"
          />
        </template>
      </UNavigationMenu>

      <UNavigationMenu :collapsed="collapsed" :items="groupItems" orientation="vertical">
        <template #groups-trailing>
          <UButton
            icon="i-lucide-plus"
            color="neutral"
            variant="ghost"
            size="xs"
            aria-label="Create new group"
            @click.stop="handleCreateGroupClick()"
          />
        </template>
      </UNavigationMenu>

      <UNavigationMenu :collapsed="collapsed" :items="utilityItems" orientation="vertical" class="mt-auto" />
    </template>

    <template #footer>
      <NavUser />
    </template>
  </UDashboardSidebar>

  <!--        &lt;!&ndash;  progress bar &ndash;&gt;-->
  <!--        <UProgress :modelValue="(entitlements.usedFileStorageBytes / entitlements.maxFileStorageBytes) * 100" />-->
  <!--        <div class="flex justify-between">-->
  <!--          <span class="text-muted-foreground text-xs"> {{ formatBytes(entitlements.usedFileStorageBytes) }} used </span>-->
  <!--          <span v-if="entitlements.maxFileStorageBytes !== -1" class="text-muted-foreground text-xs">-->
  <!--            {{ formatBytes(entitlements.maxFileStorageBytes) }} limit-->
  <!--          </span>-->
  <!--          <span v-else class="text-muted-foreground text-xs"> unlimited </span>-->
  <!--        </div>-->
</template>
