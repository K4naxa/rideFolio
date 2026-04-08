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
import { type ModalType, useModalStore } from "@/stores/modal.ts";
import { useCurrentUser } from "@/lib/composables/useCurrentUser.ts";
import { useAuth } from "@/lib/authClient.ts";
import ThemeSelectionGroup from "@/Layouts/AuthLayout/MobileBottomNav/components/ThemeSelectionGroup.vue";

const isOpen = ref(false);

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
        <div class="text-foreground/80 flex w-full items-center justify-between gap-3 px-4 py-2.5 font-medium">
          <span class="flex gap-3 font-medium">
            <Icon name="lightMode" class="size-6" />
            Display Theme
          </span>

          <ThemeSelectionGroup />
        </div>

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
