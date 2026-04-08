<script setup lang="ts">
import { Drawer, DrawerContent, DrawerTrigger } from "@/components/ui/drawer";
import { Separator } from "@/components/ui/separator";
import DrawerHeader from "../../../../components/ui/drawer/DrawerHeader.vue";
import Icon from "@/components/icons/Icon.vue";
import { Badge } from "@/components/ui/badge";
import DrawerDescription from "../../../../components/ui/drawer/DrawerDescription.vue";
import DrawerTitle from "../../../../components/ui/drawer/DrawerTitle.vue";
import UserAvatar from "@/components/ui/UserAvatar.vue";
import Button from "../../../../components/ui/button/Button.vue";
import DrawerFooter from "../../../../components/ui/drawer/DrawerFooter.vue";
import { ref } from "vue";
import { useThemeStore } from "@/stores/theme.ts";
import { type ModalType, useModalStore } from "@/stores/modal.ts";
import { useCurrentUser } from "@/lib/composables/useCurrentUser.ts";
import { useAuth } from "@/lib/authClient.ts";

const isOpen = ref(false);

const themeStore = useThemeStore();
const modalStore = useModalStore();
const { user } = useCurrentUser();
const auth = useAuth();

function handleModalOpen(modal: ModalType) {
  modalStore.onOpen(modal);
  isOpen.value = false;
}

function handleLogout() {
  auth.signOut();
  isOpen.value = false;
}
</script>

<template>
  <Drawer v-model:open="isOpen">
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
                  themeStore.theme === 'light' ? 'lightMode' : themeStore.theme === 'dark' ? 'darkMode' : 'systemMode'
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
            isOpen = false;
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
</template>

<style scoped></style>
