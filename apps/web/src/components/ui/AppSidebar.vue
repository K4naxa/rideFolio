<script setup lang="ts">
import { RouterLink } from "vue-router";
import Sidebar from "./sidebar/Sidebar.vue";
import SidebarHeader from "./sidebar/SidebarHeader.vue";
import SidebarMenuItem from "./sidebar/SidebarMenuItem.vue";
import SidebarContent from "./sidebar/SidebarContent.vue";
import SidebarGroup from "./sidebar/SidebarGroup.vue";
import SidebarMenuButton from "./sidebar/SidebarMenuButton.vue";
import SidebarGroupLabel from "@/components/ui/sidebar/SidebarGroupLabel.vue";
import SidebarGroupContent from "@/components/ui/sidebar/SidebarGroupContent.vue";
import SidebarMenuSub from "@/components/ui/sidebar/SidebarMenuSub.vue";
import SidebarMenuSubItem from "@/components/ui/sidebar/SidebarMenuSubItem.vue";
import SidebarMenuSubButton from "@/components/ui/sidebar/SidebarMenuSubButton.vue";
import { useModalStore } from "@/stores/modal";
import { useSidebar } from "@/components/ui/sidebar/utils";
import AppLogo from "../icons/AppLogo.vue";
import Icon, { type IconProps } from "../icons/Icon.vue";
import { useGroupsAll } from "@/lib/queries/groups/group-queries";
import { useVehiclesAll } from "@/lib/queries/vehicles/vehicle-queries";
import { useCurrentGroup } from "@/lib/composables/useCurrentGroup";

import { toast } from "vue-sonner";
import { capitalize, formatBytes } from "@/lib/utils";
import Label from "@/components/ui/label/Label.vue";
import Badge from "@/components/ui/badge/Badge.vue";
import { useCurrentUser } from "@/lib/composables/useCurrentUser";
import Progressbar from "@/components/ui/Progressbar.vue";
import NavUser from "@/components/NavUser.vue";
import SidebarFooter from "@/components/ui/sidebar/SidebarFooter.vue";
import Icons from "@/components/icons/Icon.vue";
import NotificationsPopover from "@/components/ResponsiveNotification.vue";
import { SidebarGroupAction } from "@/components/ui/sidebar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { useActionOptions } from "@/lib/composables/useActionOptions";
import ActionOptionItem from "@/components/ui/ActionOptionItem.vue";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/authClient.ts";
import { Separator } from "@/components/ui/separator";

interface MainSideBarLinks {
  label: string;
  icon: IconProps["name"];
  to: string;
}

const mainSidebarLinks: MainSideBarLinks[] = [
  {
    label: "Dashboard",
    icon: "home",
    to: "/dashboard",
  },
  {
    label: "Notes",
    icon: "notes",
    to: "/notes",
  },
  {
    label: "To-dos",
    icon: "todo",
    to: "/todos",
  },
  {
    label: "Timeline",
    icon: "timeline",
    to: "/timeline",
  },
];

const { actionOptions } = useActionOptions();
const { isAdmin } = useAuth();

const { data: vehicles } = useVehiclesAll();

const { data: groups } = useGroupsAll();
const { currentGroupId } = useCurrentGroup();

const { user, canCreateVehicle, entitlements } = useCurrentUser();

const isMobile = useIsMobile();

const modalStore = useModalStore();
const { setOpenMobile } = useSidebar();

const handleCreateVehicleClick = () => {
  if (!canCreateVehicle.value) {
    toast.warning("Vehicle Limit Reached", {
      description: "Please upgrade your plan to add more vehicles.",
      // action: { label: "Upgrade", onClick: () => {} },
    });

    return;
  }
  modalStore.onOpen("createVehicle");
  setOpenMobile(false);
};
</script>

<template>
  <Sidebar class="h-full border-r">
    <SidebarHeader>
      <SidebarMenuItem class="flex items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <AppLogo class="size-7" />
          <h1 class="text-lg font-medium">RideFolio</h1>
        </div>
        <NotificationsPopover />
      </SidebarMenuItem>
    </SidebarHeader>

    <SidebarContent class="bottom-safe-area">
      <SidebarGroup>
        <SidebarGroupContent>
          <SidebarMenuItem v-if="!isMobile">
            <Popover>
              <PopoverTrigger as-child>
                <SidebarMenuButton class="mb-4 w-full" variant="secondary">
                  <span class="">
                    <Icons name="plus" />
                  </span>
                  Add Activity
                </SidebarMenuButton>
              </PopoverTrigger>
              <PopoverContent side="right" align="start" class="flex flex-col gap-1 p-1">
                <ActionOptionItem v-for="option in actionOptions" :key="option.label" :option="option" />
              </PopoverContent>
            </Popover>
          </SidebarMenuItem>
          <SidebarMenuItem :key="link.label" v-for="link in mainSidebarLinks">
            <RouterLink custom v-slot="{ isActive, navigate }" :to="link.to">
              <SidebarMenuButton :isActive="isActive" @click="navigate">
                <Icon :name="link.icon" />
                {{ link.label }}
              </SidebarMenuButton>
            </RouterLink>
          </SidebarMenuItem>
        </SidebarGroupContent>
      </SidebarGroup>

      <SidebarGroup>
        <SidebarGroupLabel>
          <Icon name="carFront" />
          Vehicles
          <span class="text-muted-foreground mr-6 ml-auto text-xs font-medium">
            {{ entitlements?.usedVehicles }} / {{ entitlements?.maxVehicles }}
          </span>
          <SidebarGroupAction
            :class="[!canCreateVehicle && 'opacity-50']"
            aria-label="Create vehicle"
            @click="handleCreateVehicleClick"
            data-cy="create-vehicle-button"
          >
            <Icon name="plus" />
          </SidebarGroupAction>
        </SidebarGroupLabel>
        <SidebarGroupContent v-if="vehicles && vehicles?.length > 0" class="mb">
          <SidebarMenuSub>
            <SidebarMenuSubItem v-for="vehicle in vehicles" :key="vehicle.vehicleData.id">
              <RouterLink :to="`/vehicles/${vehicle.vehicleData.id}`" v-slot="{ isActive, navigate }" custom>
                <SidebarMenuSubButton :is-active="isActive" @click="navigate">
                  {{ vehicle.vehicleData.name }}
                </SidebarMenuSubButton>
              </RouterLink>
            </SidebarMenuSubItem>
          </SidebarMenuSub>
        </SidebarGroupContent>
      </SidebarGroup>

      <SidebarGroup data-slot="groups" class="mb-4">
        <SidebarGroupLabel>
          <Icon name="users" />
          Groups

          <SidebarGroupAction
            class="ml-auto"
            variant="ghost"
            size="icon-sm"
            @click="
              modalStore.onOpen('group');
              setOpenMobile(false);
            "
          >
            <Icon name="plus" />
          </SidebarGroupAction>
        </SidebarGroupLabel>
        <SidebarGroupContent v-if="groups && groups.length > 0">
          <SidebarMenuSub>
            <SidebarMenuSubItem v-for="group in groups" :key="group.id">
              <SidebarMenuSubButton asChild :is-active="currentGroupId === group.id">
                <RouterLink :to="`/groups/${group.id}`">{{ group.name }}</RouterLink>
              </SidebarMenuSubButton>
            </SidebarMenuSubItem>
          </SidebarMenuSub>
        </SidebarGroupContent>
      </SidebarGroup>

      <SidebarFooter class="mt-auto">
        <SidebarMenuItem v-if="isAdmin">
          <RouterLink custom v-slot="{ isActive, navigate }" to="/admin">
            <SidebarMenuButton :isActive="isActive" @click="navigate">
              <Icon name="userLock" /> Admin Controls
            </SidebarMenuButton>
          </RouterLink>
        </SidebarMenuItem>
        <SidebarMenuItem>
          <SidebarMenuButton @click="modalStore.onOpen('feedback')">
            <Icon name="feedback" />
            Send Feedback
          </SidebarMenuButton>
        </SidebarMenuItem>
        <div
          v-if="user && entitlements && entitlements.maxFileStorageBytes !== 0"
          class="bg-card my-2 space-y-2 rounded border px-3 py-2"
        >
          <!--  header -->
          <div class="flex items-end justify-between gap-4">
            <Label class="text-muted-foreground wfu">Current Plan </Label>
            <Badge variant="secondary" class="ml-auto capitalize">{{ capitalize(user.subscriptionPlan.code) }}</Badge>
          </div>

          <!--  progress bar -->
          <Progressbar :percent="(entitlements.usedFileStorageBytes / entitlements.maxFileStorageBytes) * 100" />
          <div class="flex justify-between">
            <span class="text-muted-foreground text-xs">
              {{ formatBytes(entitlements.usedFileStorageBytes) }} used
            </span>
            <span v-if="entitlements.maxFileStorageBytes !== -1" class="text-muted-foreground text-xs">
              {{ formatBytes(entitlements.maxFileStorageBytes) }} limit
            </span>
            <span v-else class="text-muted-foreground text-xs"> unlimited </span>
          </div>
        </div>

        <Separator v-if="!isMobile" />
        <NavUser />
      </SidebarFooter>
    </SidebarContent>
  </Sidebar>
</template>
