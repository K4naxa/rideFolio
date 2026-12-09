<script setup lang="ts">
import { computed, ref } from "vue";
import { type RouteLocationRaw, useRouter } from "vue-router";
import { useUser } from "@/lib/queries/user/user-queries.ts";
import { useAuth } from "@/lib/authClient.ts";
import { capitalize } from "@/lib/utils.ts";
import { useNotifications } from "@/lib/composables/useNotifications.ts";
import MobileGroupsDrawer from "@/Layouts/AuthLayout/MobileBottomNav/components/MobileGroupsDrawer.vue";
import { DialogTitle, DialogDescription } from "reka-ui";

const isOpen = ref(false);

const router = useRouter();
const { data: user } = useUser();
const { hasUnreadNotifications, unreadNotificationCount, isOpen: notificationsIsOpen } = useNotifications();

const auth = useAuth();

const triggerLabel = computed(() =>
  hasUnreadNotifications.value ? "Open profile menu, unread notifications" : "Open profile menu",
);

/** Navigates and closes the drawer behind it. */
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
    handle-only
    :title="user?.name ?? 'Profile'"
    :description="user?.email ?? 'Account and preferences'"
    :ui="{ body: 'flex flex-col gap-4 min-w-0' }"
  >
    <UButton size="xl" variant="link" color="neutral" :aria-label="triggerLabel">
      <UChip :show="hasUnreadNotifications" inset :ui="{ base: 'bg-success size-2.5' }">
        <UAvatar
          class="border-brand size-11 rounded-full bg-primary/15 text-primary"
          :alt="user?.name"
          :src="user?.image?.thumbnail.url"
          :ui="{
            fallback: 'text-primary uppercase',
            root: 'rounded-full overflow-hidden bg-primary/5',
          }"
        />
      </UChip>
    </UButton>

    <!--
      The title/description props are never rendered — this slot replaces that
      markup. They are passed so UDrawer skips its empty visually-hidden
      fallback title, which would otherwise share an id with the DrawerTitle
      below and leave the dialog without an accessible name.
    -->
    <template #header>
      <!-- Decorative: the name sits right next to it. -->
      <UAvatar
        aria-hidden="true"
        class="border-brand size-13 rounded-full text-primary"
        :alt="user?.name"
        :src="user?.image?.thumbnail.url"
        :ui="{
          fallback: 'text-primary uppercase',
          root: 'rounded-full overflow-hidden bg-primary/10',
        }"
      />
      <!--
        min-w-0 because a flex item will not shrink below its longest
        unbreakable word, and an email address is exactly that.
      -->
      <div class="ml-3 flex min-w-0 flex-1 flex-col gap-0">
        <DialogTitle as="p" class="truncate text-xl leading-tight font-medium">{{ user?.name }}</DialogTitle>
        <DialogDescription as="p" class="truncate text-sm text-muted">{{ user?.email }}</DialogDescription>
      </div>
      <UBadge v-if="user" variant="soft" color="primary" class="text-primary" size="md">
        {{ capitalize(user.subscriptionPlan.name.toLowerCase()) }}
      </UBadge>
    </template>

    <template #body>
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
          label="Settings"
          description="Manage account and preferences"
          icon="settings"
          @click="handleRouteOpen({ name: 'Settings' })"
        />

        <AppMenuRow
          label="Send Feedback"
          description="Ideas, praise or a bug report"
          icon="feedback"
          @click="handleRouteOpen({ name: 'FeedbackNew' })"
        />

        <AppMenuRow
          v-if="auth.isAdmin.value"
          label="Admin panel"
          description="Users and feedback"
          icon="shield"
          @click="handleRouteOpen({ name: 'Admin' })"
        />
      </AppMenuList>

      <AppMenuList>
        <AppMenuRow label="Log out" icon="logout" variant="action" @click="handleLogout" />
      </AppMenuList>
    </template>
  </UDrawer>
</template>
