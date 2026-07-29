<script setup lang="ts">
import { computed, ref } from "vue";
import { type ModalType, useModalStore } from "@/stores/modal.ts";
import { useCurrentUser } from "@/lib/composables/useCurrentUser.ts";
import { useUserStatsQuery } from "@/lib/queries/user/user-queries.ts";
import { useAuth } from "@/lib/authClient.ts";
import ThemeSelectionGroup from "@/Layouts/AuthLayout/MobileBottomNav/components/ThemeSelectionGroup.vue";
import { capitalize } from "@/lib/utils.ts";
import { useNotifications } from "@/lib/composables/useNotifications.ts";
import Icon from "@/components/icons/Icon.vue";
import MobileGroupsDrawer from "@/Layouts/AuthLayout/MobileBottomNav/components/MobileGroupsDrawer.vue";

const isOpen = ref(false);

const modalStore = useModalStore();
const { user } = useCurrentUser();
const {
  hasUnreadNotifications,
  unreadNotificationCount,
  isOpen: notificationsIsOpen,
} = useNotifications();

const auth = useAuth();

const { data: stats } = useUserStatsQuery(isOpen);
const memberSinceYear = computed(() =>
  user.value ? new Date(user.value.createdAt).getFullYear() : undefined,
);

function handleModalOpen(modal: ModalType) {
  modalStore.onOpen(modal);
  isOpen.value = false;
}

function handleLogout() {
  auth.signOut();
  isOpen.value = false;
}

function handleNotificationsOpen() {
  isOpen.value = false;
  notificationsIsOpen.value = true;
}

function handleClose() {
  isOpen.value = false;
}
</script>

<template>
  <UDrawer
    v-model:open="isOpen"
    handleOnly
    :ui="{ body: 'flex flex-col gap-4', footer: 'border-t -mx-4 px-4 pt-4' }"
  >
    <UButton size="xl" variant="link" color="neutral" class="">
      <UChip :show="hasUnreadNotifications" inset :ui="{ base: 'bg-success size-2.5' }">
        <UAvatar
          class="size-11 rounded-full border-brand text-brand bg-primary/15"
          :alt="user?.name"
          :src="user?.image?.thumbnail.url"
          :ui="{
            fallback: 'text-brand uppercase',
            root: ' rounded-full overflow-hidden bg-primary/5',
          }"
        />
      </UChip>
    </UButton>

    <template #header>
      <UAvatar
        class="size-13 rounded-full border-brand text-brand"
        :alt="user?.name"
        :src="user?.image?.thumbnail.url"
        :ui="{
          fallback: 'text-brand uppercase',
          root: ' rounded-full overflow-hidden bg-primary/10',
        }"
      />
      <div class="flex flex-col ml-3">
        <span class="font-medium text-xl">{{ user?.name }}</span>
        <AppMonoLabel class="text-2xs">{{ user?.email }}</AppMonoLabel>
      </div>
      <UBadge v-if="user" variant="soft" color="primary" class="ml-auto text-brand" size="md">
        {{ capitalize(user?.subscriptionPlan.name.toLowerCase()) }}
      </UBadge>
    </template>

    <template #body>
      <AppCard class="px-2 py-1">
        <dl class="divide-muted grid grid-cols-3 divide-x">
          <div class="flex flex-col items-center px-2 py-1">
            <AppMonoLabel as="dt">Vehicles</AppMonoLabel>
            <dd class="mono-data">{{ stats?.vehicleCount ?? "—" }}</dd>
          </div>
          <div class="flex flex-col items-center px-2 py-1">
            <AppMonoLabel as="dt">entries</AppMonoLabel>
            <dd class="mono-data">{{ stats?.entries.total ?? "—" }}</dd>
          </div>
          <div class="flex flex-col items-center px-2 py-1">
            <AppMonoLabel as="dt">since</AppMonoLabel>
            <dd class="mono-data">{{ memberSinceYear ?? "—" }}</dd>
          </div>
        </dl>
      </AppCard>

      <ul class="">
        <!--        Groups-->
        <MobileGroupsDrawer @navigation="handleClose" />

        <!--        Notifications -->
        <li class="flex gap-4 items-center group py-3" @click="handleNotificationsOpen">
          <div class="bg-primary/10 grid size-9 shrink-0 place-items-center rounded-lg">
            <Icon name="bell" class="text-toned" />
          </div>
          <div>
            <span class="font-medium text-sm">Notifications</span>
          </div>

          <div class="flex gap-2.5 items-center ml-auto">
            <UBadge v-if="hasUnreadNotifications" variant="solid" color="primary">
              {{ unreadNotificationCount }}
            </UBadge>
            <Icon name="chevronRight" class="text-muted" />
          </div>
        </li>

        <!--        My Plan-->
        <li class="flex gap-4 items-center group py-3" @click="handleModalOpen('my-plan')">
          <div class="bg-primary/10 grid size-9 shrink-0 place-items-center rounded-lg">
            <Icon name="users" class="text-toned" />
          </div>
          <div class="flex flex-col">
            <span class="font-medium text-sm">My plan</span>
            <span class="text-muted text-xs"> Manage your subscription plan </span>
          </div>

          <div class="flex gap-2.5 items-center ml-auto">
            <Icon name="chevronRight" class="text-muted" />
          </div>
        </li>

        <!--        Settings-->
        <li class="flex gap-4 items-center group py-3" @click="handleModalOpen('settings')">
          <div class="bg-primary/10 grid size-9 shrink-0 place-items-center rounded-lg">
            <Icon name="settings" class="text-toned" />
          </div>
          <div class="flex flex-col">
            <span class="font-medium text0sm">Settings</span>
            <span class="text-muted text-xs"> Manage account and preferences </span>
          </div>

          <div class="flex gap-2.5 items-center ml-auto">
            <Icon name="chevronRight" class="text-muted" />
          </div>
        </li>

        <!--        Send Feedback-->
        <li class="flex gap-4 items-center group py-3" @click="handleModalOpen('feedback')">
          <div class="bg-primary/10 grid size-9 shrink-0 place-items-center rounded-lg">
            <Icon name="feedback" class="text-toned" />
          </div>
          <div class="flex flex-col">
            <span class="font-medium text-sm">Send Feedback</span>
            <span class="text-muted text-xs"> Ideas, praise or a bug report </span>
          </div>

          <div class="flex gap-2.5 items-center ml-auto">
            <Icon name="chevronRight" class="text-muted" />
          </div>
        </li>
      </ul>

      <div>
        <AppMonoLabel>appearance</AppMonoLabel>
        <ThemeSelectionGroup variant="big" />
      </div>
    </template>

    <template #footer>
      <UButton
        label="Log Out"
        @click="handleLogout"
        size="xl"
        variant="subtle"
        class="justify-center"
      />
    </template>
  </UDrawer>
</template>

<style scoped></style>
