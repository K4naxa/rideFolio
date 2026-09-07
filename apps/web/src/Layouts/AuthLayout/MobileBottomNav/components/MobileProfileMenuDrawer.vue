<script setup lang="ts">
import { computed, ref } from "vue";
import { type RouteLocationRaw, useRouter } from "vue-router";
import { type ModalType, useModalStore } from "@/stores/modal.ts";
import { useUser, useUserStats } from "@/lib/queries/user/user-queries.ts";
import { useAuth } from "@/lib/authClient.ts";
import ThemeSelectionGroup from "@/Layouts/AuthLayout/MobileBottomNav/components/ThemeSelectionGroup.vue";
import { capitalize } from "@/lib/utils.ts";
import { useNotifications } from "@/lib/composables/useNotifications.ts";
import MobileGroupsDrawer from "@/Layouts/AuthLayout/MobileBottomNav/components/MobileGroupsDrawer.vue";

const isOpen = ref(false);

const modalStore = useModalStore();
const router = useRouter();
const { data: user } = useUser();
const {
  hasUnreadNotifications,
  unreadNotificationCount,
  isOpen: notificationsIsOpen,
} = useNotifications();

const auth = useAuth();

const { data: stats } = useUserStats(isOpen);
const memberSinceYear = computed(() =>
  user.value ? new Date(user.value.createdAt).getFullYear() : undefined,
);

function handleModalOpen(modal: ModalType) {
  modalStore.onOpen(modal);
  isOpen.value = false;
}

/** Same job as handleModalOpen, for the entries that are routes now. */
function handleRouteOpen(to: RouteLocationRaw) {
  void router.push(to);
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
    :ui="{
      body: 'flex flex-col gap-4 min-w-0',
      header: 'min-w-0',
      footer: 'border-t -mx-4 px-4 pt-4',
    }"
  >
    <UButton size="xl" variant="link" color="neutral" class="">
      <UChip :show="hasUnreadNotifications" inset :ui="{ base: 'bg-success size-2.5' }">
        <UAvatar
          class="size-11 rounded-full border-brand text-primary bg-primary/15"
          :alt="user?.name"
          :src="user?.image?.thumbnail.url"
          :ui="{
            fallback: 'text-primary uppercase',
            root: ' rounded-full overflow-hidden bg-primary/5',
          }"
        />
      </UChip>
    </UButton>

    <template #header>
      <UAvatar
        class="size-13 rounded-full border-brand text-primary"
        :alt="user?.name"
        :src="user?.image?.thumbnail.url"
        :ui="{
          fallback: 'text-primary uppercase',
          root: ' rounded-full overflow-hidden bg-primary/10',
        }"
      />
      <!--
        min-w-0 because a flex item will not shrink below its longest
        unbreakable word, and an email address is exactly that. The theme's own
        `wrapper` slot carries this; writing the block by hand opts out of it.
      -->
      <div class="ml-3 flex min-w-0 flex-col">
        <span class="truncate font-medium text-xl">{{ user?.name }}</span>
        <AppMonoLabel class="truncate text-2xs">{{ user?.email }}</AppMonoLabel>
      </div>
      <UBadge v-if="user" variant="soft" color="primary" class="ml-auto text-primary" size="md">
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

      <AppMenuList>
        <MobileGroupsDrawer @navigation="handleClose" />

        <AppMenuRow label="Notifications" icon="bell" @click="handleNotificationsOpen">
          <template #trailing>
            <UBadge v-if="hasUnreadNotifications" variant="solid" color="primary">
              {{ unreadNotificationCount }}
            </UBadge>
          </template>
        </AppMenuRow>

        <AppMenuRow
          label="My plan"
          description="Manage your subscription plan"
          icon="users"
          @click="handleModalOpen('my-plan')"
        />

        <AppMenuRow
          label="Settings"
          description="Manage account and preferences"
          icon="settings"
          @click="handleModalOpen('settings')"
        />

        <AppMenuRow
          label="Send Feedback"
          description="Ideas, praise or a bug report"
          icon="feedback"
          @click="handleRouteOpen({ name: 'FeedbackNew' })"
        />
      </AppMenuList>

      <div class="flex flex-col gap-1.5">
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
