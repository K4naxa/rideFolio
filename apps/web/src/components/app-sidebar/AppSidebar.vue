<script setup lang="ts">
import { computed, type Component } from "vue";
import { useModalStore } from "@/stores/modal.ts";
import AppLogo from "../icons/AppLogo.vue";
import { useGroupsAll } from "@/lib/queries/groups/group-queries.ts";
import { useVehiclesAll } from "@/lib/queries/vehicles/vehicle-queries.ts";
import { AppIcons } from "@/assets/AppIcons.ts";

import { useCurrentUser } from "@/lib/composables/useCurrentUser.ts";
import NavUser from "@/components/app-sidebar/components/NavUser.vue";
import SidebarNavItem from "@/components/app-sidebar/components/SidebarNavItem.vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { useAuth } from "@/lib/authClient.ts";
import SidebarCreateLogPopover from "@/components/app-sidebar/components/SidebarCreateLogPopover.vue";
import NotificationTrigger from "@/components/notifications/NotificationTrigger.vue";
import VehicleAvatar from "@/components/vehicles/VehicleAvatar.vue";
import { useToast } from "@nuxt/ui/composables";
import { cn } from "@/lib/utils.ts";

const { isAdmin } = useAuth();
const toast = useToast();

const { data: vehicles } = useVehiclesAll();
const { data: groups } = useGroupsAll();
const { canCreateVehicle } = useCurrentUser();

const isMobile = useIsMobile();
const modalStore = useModalStore();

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
  modalStore.onOpen("createVehicle");
};

const handleCreateGroupClick = () => {
  modalStore.onOpen("group");
};

interface NavItem {
  label: string;
  icon: Component;
  to: string;
}

const navItems: NavItem[] = [
  { label: "Dashboard", icon: AppIcons.home, to: "/dashboard" },
  { label: "Notes", icon: AppIcons.notes, to: "/notes" },
  { label: "To-dos", icon: AppIcons.todo, to: "/todos" },
  { label: "Timeline", icon: AppIcons.timeline, to: "/timeline" },
];

/** Admin only appears for admins, so this has to stay reactive. */
const utilityItems = computed<NavItem[]>(() =>
  isAdmin.value ? [{ label: "Admin Controls", icon: AppIcons.shield, to: "/admin" }] : [],
);

/** Shared row shape for vehicle and group entries. */
const ROW_BASE = "flex items-center rounded-lg transition-colors duration-75";
</script>

<template>
  <USidebar v-if="!isMobile" :ui="{ root: 'w-63' }">
    <template #default>
      <div class="flex w-full items-center justify-between gap-4">
        <div class="flex items-center gap-2.5">
          <AppLogo class="size-5.5" />
          <h1 class="text-highlighted text-base font-semibold">RideFolio</h1>
        </div>
        <NotificationTrigger />
      </div>

      <SidebarCreateLogPopover />

      <!-- ── NAVIGATE ─────────────────────────────────────────────────── -->
      <nav aria-label="Primary" class="flex flex-col gap-0.5">
        <AppMonoLabel as="h2" class="px-2 pb-1">Navigate</AppMonoLabel>
        <SidebarNavItem
          v-for="item in navItems"
          :key="item.to"
          :label="item.label"
          :icon="item.icon"
          :to="item.to"
          class="text-base!"
        />
      </nav>

      <!-- ── VEHICLES ─────────────────────────────────────────────────── -->
      <nav aria-label="Vehicles" class="flex flex-col gap-0.5">
        <AppSectionHeader as="h2" title="Vehicles" class="px-2 pb-1">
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

        <RouterLink
          v-for="vehicle in vehicles ?? []"
          :key="vehicle.vehicleData.id"
          v-slot="{ href, isActive, navigate }"
          :to="`/vehicles/${vehicle.vehicleData.id}`"
          custom
        >
          <a
            :href="href"
            :class="cn(ROW_BASE, 'gap-2.5 p-2', isActive ? 'bg-elevated' : 'hover:bg-elevated/60')"
            @click="navigate"
          >
            <VehicleAvatar
              :image="vehicle.vehicleData.image"
              :type="vehicle.vehicleData.type.code"
              class="h-7 w-9 aspect-video shrink-0 rounded-sm"
            />

            <span class="flex min-w-0 flex-1 flex-col">
              <span
                class="truncate font-medium"
                :class="isActive ? 'text-highlighted' : 'text-toned'"
              >
                {{ vehicle.vehicleData.name }}
              </span>
              <span
                v-if="vehicle.vehicleData.licensePlate"
                class="text-muted truncate font-mono text-xs"
              >
                {{ vehicle.vehicleData.licensePlate }}
              </span>
            </span>
          </a>
        </RouterLink>
      </nav>

      <!-- ── GROUPS ───────────────────────────────────────────────────── -->
      <nav aria-label="Groups" class="flex flex-col gap-0.5">
        <AppSectionHeader as="h2" title="Groups" class="px-2 pb-1">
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

        <RouterLink
          v-for="group in groups ?? []"
          :key="group.id"
          v-slot="{ href, isActive, navigate }"
          :to="`/groups/${group.id}`"
          custom
        >
          <a
            :href="href"
            :class="
              cn(
                ROW_BASE,
                'justify-between font-medium gap-2 px-2 py-1.5 text-base',
                isActive
                  ? 'bg-elevated text-highlighted'
                  : 'text-toned hover:bg-elevated/60 hover:text-default',
              )
            "
            @click="navigate"
          >
            <span class="truncate">{{ group.name }}</span>
          </a>
        </RouterLink>
      </nav>

      <!-- Utilities sit against the account block, per the design. -->
      <div class="mt-auto flex flex-col gap-0.5">
        <SidebarNavItem
          label="Send Feedback"
          :icon="AppIcons.feedback"
          @select="modalStore.onOpen('feedback')"
        />
        <SidebarNavItem
          v-for="item in utilityItems"
          :key="item.to"
          :label="item.label"
          :icon="item.icon"
          :to="item.to"
        />
      </div>
    </template>

    <template #footer>
      <NavUser />
    </template>
  </USidebar>
</template>
