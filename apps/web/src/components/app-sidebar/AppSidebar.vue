<script setup lang="ts">
import { computed } from "vue";
import { useRouter } from "vue-router";
import AppLogo from "../icons/AppLogo.vue";
import { useGroupSummaries } from "@/lib/queries/groups/group-queries.ts";
import { useVehicles } from "@/lib/queries/vehicles/vehicle-queries.ts";
import { AppIcons } from "@/assets/AppIcons.ts";

import { useEntitlements } from "@/lib/composables/useEntitlements";
import NavUser from "@/components/app-sidebar/components/NavUser.vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { useAuth } from "@/lib/authClient.ts";
import NotificationTrigger from "@/components/notifications/NotificationTrigger.vue";
import VehicleAvatar from "@/components/vehicles/VehicleAvatar.vue";
import { useToast } from "@nuxt/ui/composables";
import type { NavigationMenuItem } from "@nuxt/ui";

const { isAdmin } = useAuth();
const toast = useToast();

const { data: vehicles } = useVehicles();
const { data: groups } = useGroupSummaries();
const { canCreateVehicle } = useEntitlements();

const isMobile = useIsMobile();
const router = useRouter();

const handleCreateVehicleClick = () => {
  if (!canCreateVehicle.value) {
    toast.add({
      title: "Vehicle Limit Reached",
      description: "Please upgrade your plan to add more vehicles.",
      color: "warning",
      icon: AppIcons.alert,
    });

    return;
  }
  void router.push({ name: "VehicleNew" });
};

const handleCreateGroupClick = () => {
  void router.push({ name: "GroupNew" });
};

// base navigation items that are always present, regardless of user role or entitlements.
const navItems: NavigationMenuItem[] = [
  { label: "Dashboard", icon: AppIcons.home, to: "/dashboard" },
  { label: "Timeline", icon: AppIcons.timeline, to: "/timeline" },
];

// Utility navigation items on the bottom of the layout
const utilityItems = computed<NavigationMenuItem[]>(() => {
  const items: NavigationMenuItem[] = [{ label: "Send feedback", icon: AppIcons.feedback, to: "/feedback/new" }];

  if (isAdmin.value) {
    items.push({ label: "Admin", icon: AppIcons.shield, to: "/admin" });
  }

  return items;
});

// Vehicle navigation items
const vehicleNavItems = computed<NavigationMenuItem[]>(() => {
  return (
    vehicles.value?.map((vehicle) => ({
      label: vehicle.name,
      icon: AppIcons.car,
      to: `/vehicles/${vehicle.id}`,
      image: vehicle.image,
      typeCode: vehicle.type.code,
    })) ?? []
  );
});

const groupNavItems = computed<NavigationMenuItem[]>(() => {
  return (
    groups.value?.map((group) => ({
      label: group.name,
      to: `/groups/${group.id}`,
    })) ?? []
  );
});
</script>

<template>
  <!--
    `inset` neutralises the theme's `border-e` with `border-transparent`, but the unlayered
    `* { border-color: var(--ui-border) }` in main.css outranks any utility layer and paints it
    back. Zeroing the width is the only thing that rule can't undo.
  -->
  <USidebar
    v-if="!isMobile"
    variant="inset"
    :ui="{
      container: 'border-0 pt-[calc(var(--safe-area-top)+(--spacing(4)))]',
      header: 'border-0 min-h-0',
      footer: 'pb-0',
    }"
  >
    <template #header>
      <div class="flex w-full items-center justify-between gap-4">
        <div class="flex items-center gap-2.5">
          <AppLogo class="size-5.5" data-brand-logo />
          <h1 class="text-highlighted text-base font-semibold">RideFolio</h1>
        </div>
        <NotificationTrigger />
      </div>
    </template>
    <template #default>
      <SidebarCreateActivityPopover />

      <!-- ── NAVIGATE ─────────────────────────────────────────────────── -->
      <nav aria-label="Primary" class="flex flex-col gap-0.5">
        <AppMonoLabel as="h2" class="px-2 pb-1">Navigate</AppMonoLabel>
        <UNavigationMenu :items="navItems" orientation="vertical" />
      </nav>

      <!-- ── VEHICLES ─────────────────────────────────────────────────── -->
      <nav aria-label="Vehicles" class="flex flex-col gap-0.5">
        <AppSectionHeader variant="caption" as="h2" title="Vehicles" class="px-2 pb-1">
          <template #actions>
            <UButton
              :icon="AppIcons.plus"
              color="neutral"
              variant="ghost"
              size="xs"
              aria-label="Create vehicle"
              @click.stop="handleCreateVehicleClick"
            />
          </template>
        </AppSectionHeader>

        <UNavigationMenu :items="vehicleNavItems" orientation="vertical">
          <template #item="{ item }">
            <div class="flex items-center gap-2.5">
              <VehicleAvatar
                :image="item.image"
                :type="item.typeCode"
                sizes="36px"
                class="h-7 w-9 aspect-video shrink-0 rounded-sm"
              />
              <span class="truncate">{{ item.label }}</span>
            </div>
          </template>
        </UNavigationMenu>
      </nav>

      <!-- ── GROUPS ───────────────────────────────────────────────────── -->
      <nav aria-label="Groups" class="flex flex-col gap-0.5">
        <AppSectionHeader variant="caption" as="h2" title="Groups" class="px-2 pb-1">
          <template #actions>
            <UButton
              :icon="AppIcons.plus"
              color="neutral"
              variant="ghost"
              square
              size="xs"
              aria-label="Create new group"
              @click.stop="handleCreateGroupClick"
            />
          </template>
        </AppSectionHeader>
        <UNavigationMenu :items="groupNavItems" orientation="vertical" />
      </nav>

      <UNavigationMenu :items="utilityItems" orientation="vertical" class="mt-auto" />
    </template>

    <template #footer>
      <NavUser />
    </template>
  </USidebar>
</template>
