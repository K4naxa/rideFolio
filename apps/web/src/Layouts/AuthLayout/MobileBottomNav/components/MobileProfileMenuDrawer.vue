<script setup lang="ts">
import { Separator } from "@/components/ui/separator";
import Icon from "@/components/icons/Icon.vue";

import DrawerFooter from "../../../../components/ui/drawer/DrawerFooter.vue";
import { ref } from "vue";
import { type ModalType, useModalStore } from "@/stores/modal.ts";
import { useCurrentUser } from "@/lib/composables/useCurrentUser.ts";
import { useAuth } from "@/lib/authClient.ts";
import { useRouter } from "vue-router";
import ThemeSelectionGroup from "@/Layouts/AuthLayout/MobileBottomNav/components/ThemeSelectionGroup.vue";
import MobileGroupsDrawer from "@/Layouts/AuthLayout/MobileBottomNav/components/MobileGroupsDrawer.vue";

const isOpen = ref(false);

const modalStore = useModalStore();
const { user } = useCurrentUser();
const auth = useAuth();
const router = useRouter();

function handleModalOpen(modal: ModalType) {
  modalStore.onOpen(modal);
  isOpen.value = false;
}

function handleNavigate(to: string) {
  router.push(to);
  isOpen.value = false;
}

function handleLogout() {
  auth.signOut();
  isOpen.value = false;
}

function handleClose() {
  isOpen.value = false;
}
</script>

<template>
  <Drawer title="Me" v-model:open="isOpen" Description="">
    <DrawerTrigger asChild>
      <UButton
        size="xl"
        variant="link"
        color="neutral"
        class="flex h-fit flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-[0.625rem] font-medium tracking-wide"
      >
        <Icon name="user" class="size-6" />
        <span>Me</span>
      </UButton>
    </DrawerTrigger>

    <DrawerContent>
      <DrawerHeader>
        <div class="flex items-center justify-between gap-4">
          <h2 class="text-highlighted font-semibold">Me</h2>

          <UButton color="neutral" variant="ghost" icon="i-lucide-x" @click="isOpen = false" />
        </div>
      </DrawerHeader>
      <div>
        <!-- User identity card -->
        <div class="bg-elevated/50 flex items-center gap-4 rounded px-2 py-2">
          <UAvatar class="size-12 rounded-lg" :alt="user?.name" :src="user?.image?.thumbnail.url" />

          <div class="w-full">
            <div class="flex w-full items-center justify-between gap-4">
              <p class="text-foreground truncate text-lg leading-tight font-semibold">
                {{ user?.name }}
              </p>
              <UBadge variant="soft">{{ user?.subscriptionPlan.name }}</UBadge>
            </div>
            <p class="text-muted-foreground mt-0.5 truncate text-sm">{{ user?.email }}</p>
          </div>
        </div>
      </div>

      <!-- Workspace -->
      <nav class="mt-4 flex flex-col py-1">
        <p class="text-muted-foreground px-4 pt-1 pb-1 text-[0.65rem] font-semibold tracking-wider uppercase">
          Workspace
        </p>
        <!--        <UButton variant="link" size="xl" color="neutral" @click="handleNavigate('/notes')">-->
        <!--          <Icon name="notes" />-->
        <!--          <span>Notes</span>-->
        <!--        </UButton>-->
        <!--        <UButton variant="link" size="xl" color="neutral" @click="handleNavigate('/todos')">-->
        <!--          <Icon name="todo" />-->
        <!--          <span>To-dos</span>-->
        <!--        </UButton>-->
        <MobileGroupsDrawer @navigation="handleClose()" />
      </nav>

      <!-- Account -->
      <nav class="flex flex-col py-1">
        <p class="text-muted-foreground px-4 pt-1 pb-1 text-[0.65rem] font-semibold tracking-wider uppercase">
          Account
        </p>
        <UButton variant="link" size="xl" color="neutral" @click="handleModalOpen('my-plan')">
          <Icon name="billing" />
          <span>My Plan</span>
        </UButton>
        <UButton variant="link" size="xl" color="neutral" @click="handleModalOpen('settings')">
          <Icon name="settings" />
          <span>Settings</span>
        </UButton>
        <UButton variant="link" size="xl" color="neutral" @click="handleModalOpen('feedback')">
          <Icon name="feedback" />
          <span>Send Feedback</span>
        </UButton>
      </nav>

      <Separator />

      <!-- Appearance -->
      <div class="text-foreground/80 flex items-center justify-between gap-3 px-4 py-2.5 font-medium">
        <span class="flex items-center gap-3">
          <Icon name="lightMode" />
          Display Theme
        </span>
        <ThemeSelectionGroup />
      </div>

      <Separator />

      <DrawerFooter class="p-0">
        <UButton variant="link" size="xl" color="error" @click="handleLogout">
          <Icon name="logout" />
          <span>Log out</span>
        </UButton>
      </DrawerFooter>
    </DrawerContent>
  </Drawer>
</template>

<style scoped></style>
