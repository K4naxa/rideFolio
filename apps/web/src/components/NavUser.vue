<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";
import DropdownMenu from "@/components/ui/dropdown-menu/DropdownMenu.vue";
import DropdownMenuContent from "@/components/ui/dropdown-menu/DropdownMenuContent.vue";
import DropdownMenuGroup from "@/components/ui/dropdown-menu/DropdownMenuGroup.vue";
import DropdownMenuItem from "@/components/ui/dropdown-menu/DropdownMenuItem.vue";
import DropdownMenuLabel from "@/components/ui/dropdown-menu/DropdownMenuLabel.vue";
import DropdownMenuSeparator from "@/components/ui/dropdown-menu/DropdownMenuSeparator.vue";
import DropdownMenuTrigger from "@/components/ui/dropdown-menu/DropdownMenuTrigger.vue";
import SidebarMenuButton from "@/components/ui/sidebar/SidebarMenuButton.vue";
import { useAuth } from "@/lib/authClient";
import { useCurrentUser } from "@/lib/composables/useCurrentUser";
import { useIsMobile } from "@/lib/composables/useMediaQuery";
import { useModalStore } from "@/stores/modal";
import { EllipsisVerticalIcon } from "@lucide/vue";
import { ref } from "vue";
import UserAvatar from "@/components/ui/UserAvatar.vue";
import ThemeSelectionGroup from "@/Layouts/AuthLayout/MobileBottomNav/components/ThemeSelectionGroup.vue";

const isMobile = useIsMobile();
const { user } = useCurrentUser();
const modalStore = useModalStore();

const auth = useAuth();

const isOpen = ref(false);
</script>

<template>
  <DropdownMenu v-if="!isMobile" v-model:open="isOpen">
    <DropdownMenuTrigger asChild>
      <SidebarMenuButton class="h-fit py-2">
        <UserAvatar :name="user?.name" :image="user?.image" />

        <div class="grid flex-1 text-left text-sm leading-tight">
          <span class="truncate font-medium">{{ user?.name }}</span>
          <span class="text-muted-foreground truncate text-xs">
            {{ user?.subscriptionPlan.name }}
          </span>
        </div>
        <EllipsisVerticalIcon class="ml-auto" />
      </SidebarMenuButton>
    </DropdownMenuTrigger>
    <DropdownMenuContent class="min-w-64" side="right" align="end">
      <DropdownMenuLabel class="p-0 font-normal">
        <div class="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
          <UserAvatar class="size-9" :name="user?.name" :image="user?.image" />

          <div class="grid flex-1 text-left text-sm leading-tight">
            <span class="text-foreground truncate font-medium">{{ user?.name }}</span>
            <span class="text-muted-foreground truncate text-xs"> {{ user?.email }} </span>
          </div>
        </div>
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuGroup>
        <div class="flex items-center gap-2 p-2 py-1.5">
          <Icon name="lightMode" class="size-4.5" />
          Theme

          <ThemeSelectionGroup class="ml-auto" />
        </div>

        <DropdownMenuItem @click="modalStore.onOpen('my-plan')">
          <Icon name="billing" class="size-4.5" />
          My Plan
        </DropdownMenuItem>
        <DropdownMenuItem @click="modalStore.onOpen('settings')">
          <Icon name="settings" class="size-4.5" />
          Settings
        </DropdownMenuItem>
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <DropdownMenuItem @click="auth.signOut()">
        <Icon name="logout" class="size-4.5" />
        Log out
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
