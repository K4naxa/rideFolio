<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";
import { Drawer, DrawerContent, DrawerTrigger } from "@/components/ui/drawer";

import Button from "@/components/ui/button/Button.vue";
import { type ModalType, useModalStore } from "@/stores/modal";
import { useActionOptions } from "@/lib/composables/useActionOptions";
import { ref } from "vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery";
import DrawerHeader from "@/components/ui/drawer/DrawerHeader.vue";
import DrawerTitle from "@/components/ui/drawer/DrawerTitle.vue";
import DrawerDescription from "@/components/ui/drawer/DrawerDescription.vue";
import { RouteIcon } from "@lucide/vue";
import VehicleNav from "@/components/vehicles/VehicleNav.vue";

import { useCurrentUser } from "@/lib/composables/useCurrentUser";
import DrawerFooter from "@/components/ui/drawer/DrawerFooter.vue";
import { useAuth } from "@/lib/authClient";
import { useThemeStore } from "@/stores/theme.ts";
import UserAvatar from "@/components/ui/UserAvatar.vue";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";

const modalStore = useModalStore();
const { user } = useCurrentUser();
const auth = useAuth();

const { actionOptions } = useActionOptions();

const isCreateDrawerOpen = ref(false);
const isVehicleDrawerOpen = ref(false);
const isProfileDrawerOpen = ref(false);
const isMobile = useIsMobile();

function handleModalOpen(modal: ModalType) {
  modalStore.onOpen(modal);
  isProfileDrawerOpen.value = false;
}

function handleLogout() {
  auth.signOut();
  isProfileDrawerOpen.value = false;
}

const themeStore = useThemeStore();
</script>

<template>
  <section v-if="isMobile">
    <div
      class="bg-background/85 bottom-safe-area! fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 items-center border-t px-1 py-1 backdrop-blur-md"
    >
      <!-- Dashboard -->
      <RouterLink
        to="/dashboard"
        active-class="text-accent!  bg-sidebar-accent!"
        class="text-muted-foreground flex h-fit flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-[0.625rem] font-medium tracking-wide transition-colors duration-100"
      >
        <Icon name="home" class="size-6" />
        <span>Dashboard</span>
      </RouterLink>

      <!-- Vehicles Drawer -->
      <Drawer v-model:open="isVehicleDrawerOpen" placement="bottom">
        <DrawerTrigger asChild>
          <button
            class="text-muted-foreground active:text-primary flex h-fit flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-[0.625rem] font-medium tracking-wide transition-colors duration-100"
          >
            <Icon name="carFront" class="size-6" />
            <span>Vehicles</span>
          </button>
        </DrawerTrigger>
        <DrawerContent>
          <DrawerHeader class="sr-only">
            <DrawerTitle>Your Vehicles</DrawerTitle>
            <DrawerDescription>Navigate to a vehicle page</DrawerDescription>
          </DrawerHeader>
          <VehicleNav @navigate="isVehicleDrawerOpen = false" />
        </DrawerContent>
      </Drawer>

      <!-- Create Action Drawer — centre FAB -->
      <Drawer v-model:open="isCreateDrawerOpen" placement="bottom">
        <DrawerTrigger asChild>
          <button
            aria-label="Create new"
            class="bg-primary mx-auto flex size-11 items-center justify-center rounded-full shadow-lg transition-transform duration-100 active:scale-95"
          >
            <Icon name="plus" class="text-primary-foreground size-6" />
          </button>
        </DrawerTrigger>

        <DrawerContent>
          <DrawerHeader class="pb-1">
            <DrawerTitle class="text-lg">Create new</DrawerTitle>
            <DrawerDescription>What would you like to log?</DrawerDescription>
          </DrawerHeader>

          <div class="flex flex-col gap-3 px-4 pt-2 pb-6">
            <button
              v-for="option in actionOptions"
              :key="option.label"
              :data-cy="option.cypressDataAttr"
              class="border-border active:bg-muted flex items-start gap-4 rounded-2xl py-2 text-left"
              @click="
                option.onClick();
                isCreateDrawerOpen = false;
              "
            >
              <div :class="['flex size-11 items-center justify-center rounded-xl', option.iconBg]">
                <Icon :name="option.icon" :class="['size-7', option.iconColor]" />
              </div>
              <div>
                <p class="text-foreground leading-tight font-semibold">{{ option.label }}</p>
                <p class="text-muted-foreground text-sm leading-snug">{{ option.description }}</p>
              </div>
            </button>
          </div>
        </DrawerContent>
      </Drawer>

      <!-- Timeline -->
      <RouterLink
        to="/timeline"
        active-class="text-accent!  bg-sidebar-accent!"
        class="text-muted-foreground flex h-fit flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-[0.625rem] font-medium tracking-wide transition-colors duration-100"
      >
        <RouteIcon class="size-6" />
        <span>Timeline</span>
      </RouterLink>

      <!-- Profile Drawer -->
      <Drawer v-model:open="isProfileDrawerOpen">
        <DrawerTrigger asChild>
          <button
            class="text-muted-foreground active:text-accent flex h-fit flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-[0.625rem] font-medium tracking-wide transition-colors duration-100"
          >
            <Icon name="user" class="size-6" />
            <span>Profile</span>
          </button>
        </DrawerTrigger>

        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle class="sr-only">Profile</DrawerTitle>
            <DrawerDescription class="sr-only">Profile navigation menu</DrawerDescription>

            <!-- User identity card -->
            <div class="flex items-center gap-4">
              <UserAvatar class="size-12" :name="user?.name" :image="user?.image" />

              <div class="w-full">
                <div class="flex w-full items-center justify-between gap-4">
                  <p class="text-foreground truncate text-lg leading-tight font-semibold">
                    {{ user?.name }}
                  </p>
                  <Badge variant="muted">{{ user?.subscriptionPlan.name }}</Badge>
                </div>
                <p class="text-muted-foreground mt-0.5 truncate text-sm">{{ user?.email }}</p>
              </div>
            </div>
          </DrawerHeader>

          <Separator />

          <!-- Menu items -->
          <nav class="flex flex-col">
            <Drawer v-slot="{ onOpenChange }">
              <DrawerTrigger asChild>
                <Button variant="menu" class="justify-start">
                  <Icon
                    :name="
                      themeStore.theme === 'light'
                        ? 'lightMode'
                        : themeStore.theme === 'dark'
                          ? 'darkMode'
                          : 'systemMode'
                    "
                  />
                  Display Theme
                </Button>
              </DrawerTrigger>
              <DrawerContent>
                <DrawerHeader>
                  <DrawerTitle>Display Mode</DrawerTitle>
                  <DrawerDescription>Select the display mode for the app.</DrawerDescription>
                </DrawerHeader>

                <Button
                  variant="menu"
                  @click="
                    themeStore.setTheme('light');
                    onOpenChange(false);
                  "
                >
                  <Icon name="lightMode" />
                  Light
                  <Icon v-if="themeStore.theme === 'light'" name="check" class="text-primary ml-auto" />
                </Button>
                <Button
                  variant="menu"
                  @click="
                    themeStore.setTheme('dark');
                    onOpenChange(false);
                  "
                >
                  <Icon name="darkMode" />
                  Dark
                  <Icon v-if="themeStore.theme === 'dark'" name="check" class="text-primary ml-auto" />
                </Button>
                <Button
                  variant="menu"
                  @click="
                    themeStore.setTheme('system');
                    onOpenChange(false);
                  "
                >
                  <Icon name="systemMode" />
                  System preference
                  <Icon v-if="themeStore.theme === 'system'" name="check" class="text-primary ml-auto" />
                </Button>
              </DrawerContent>
            </Drawer>

            <Button
              variant="menu"
              @click="
                modalStore.onOpen('feedback');
                isProfileDrawerOpen = false;
              "
            >
              <Icon name="feedback" />
              <span>Send Feedback</span>
            </Button>
            <Button variant="menu" @click="handleModalOpen('my-plan')">
              <Icon name="billing" />
              <span class="">My Plan</span>
            </Button>

            <Button variant="menu" @click="handleModalOpen('settings')">
              <Icon name="settings" />
              <span class="">Settings</span>
            </Button>
          </nav>
          <Separator />

          <DrawerFooter class="p-0">
            <Button variant="menu" @click="handleLogout">
              <Icon name="logout" />
              <span class="">Log out</span>
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </div>
  </section>
</template>
