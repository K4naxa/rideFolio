<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";

import { ref } from "vue";
import { type ModalType, useModalStore } from "@/stores/modal.ts";
import { useCurrentUser } from "@/lib/composables/useCurrentUser.ts";
import { useAuth } from "@/lib/authClient.ts";
import ThemeSelectionGroup from "@/Layouts/AuthLayout/MobileBottomNav/components/ThemeSelectionGroup.vue";
import MobileGroupsDrawer from "@/Layouts/AuthLayout/MobileBottomNav/components/MobileGroupsDrawer.vue";
import { AppIcons } from "@/assets/AppIcons.ts";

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

function handleClose() {
  isOpen.value = false;
}
</script>

<template>
  <UDrawer v-model:open="isOpen" handleOnly>
    <UButton
      size="xl"
      variant="link"
      color="neutral"
      class="flex h-fit flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-[0.625rem] font-medium tracking-wide"
    >
      <Icon name="user" class="size-6" />
      <span>Me</span>
    </UButton>

    <template #header>
      <div class="flex items-center justify-between gap-4">
        <h2>Me</h2>

        <UButton color="neutral" variant="ghost" :icon="AppIcons.close" @click="isOpen = false" />
      </div>
    </template>
    <template #body>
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

      <!-- Workspace -->
      <div class="mt-4 flex flex-col py-1">
        <p class="text-muted-foreground pt-1 pb-1 text-[0.65rem] font-semibold tracking-wider uppercase">Workspace</p>
        <nav class="flex flex-col divide-y rounded border">
          <UButton
            variant="link"
            active-color="primary"
            size="xl"
            class="rounded-none px-3 py-2.5"
            color="neutral"
            to="/notes"
            @click="isOpen = false"
            :icon="AppIcons.notes"
            label="Notes"
          />

          <UButton
            variant="link"
            size="xl"
            to="/todos"
            active-color="primary"
            class="rounded-none px-3 py-2.5"
            color="neutral"
            @click="isOpen = false"
            :icon="AppIcons.todo"
            label="To-dos"
          />

          <MobileGroupsDrawer @navigation="handleClose()" />
        </nav>
      </div>

      <!-- Account -->
      <div class="mt-4 flex flex-col py-1">
        <p class="text-muted-foreground pt-1 pb-1 text-[0.65rem] font-semibold tracking-wider uppercase">Account</p>
        <nav class="flex flex-col divide-y rounded border">
          <UButton
            variant="link"
            size="xl"
            class="rounded-none px-3 py-2.5"
            color="neutral"
            @click="handleModalOpen('my-plan')"
          >
            <Icon name="billing" />
            <span>My Plan</span>
          </UButton>
          <UButton
            variant="link"
            size="xl"
            class="rounded-none px-3 py-2.5"
            color="neutral"
            @click="handleModalOpen('settings')"
          >
            <Icon name="settings" />
            <span>Settings</span>
          </UButton>
          <UButton
            variant="link"
            size="xl"
            class="rounded-none px-3 py-2.5"
            color="neutral"
            @click="handleModalOpen('feedback')"
          >
            <Icon name="feedback" />
            <span>Send Feedback</span>
          </UButton>

          <!-- Appearance -->
          <div class="text-muted flex items-center justify-between gap-2.5 px-3 py-1.5 font-medium">
            <span class="flex items-center gap-2.5">
              <Icon name="lightMode" />
              Display Theme
            </span>
            <ThemeSelectionGroup />
          </div>
        </nav>
      </div>

      <UButton
        variant="subtle"
        class="mt-4 w-full"
        size="lg"
        color="error"
        :icon="AppIcons.logout"
        label="Log out"
        @click="handleLogout"
      />
    </template>
  </UDrawer>
</template>

<style scoped></style>
