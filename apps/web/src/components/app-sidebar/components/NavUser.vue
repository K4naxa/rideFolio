<script setup lang="ts">
import { useAuth } from "@/lib/authClient.ts";
import { useUser } from "@/lib/queries/user/user-queries";
import { useModalStore } from "@/stores/modal.ts";
import { computed, ref } from "vue";
import UserAvatar from "@/components/ui/UserAvatar.vue";
import { AppIcons } from "@/assets/AppIcons.ts";
import type { DropdownMenuItem } from "@nuxt/ui";
import { useThemeStore } from "@/stores/theme.ts";

const { data: user } = useUser();
const modalStore = useModalStore();

// Mirrors the dropdown's open state onto the trigger item, which otherwise loses its hover style once the menu takes focus.
const isOpen = ref(false);

const auth = useAuth();

const themeStore = useThemeStore();

const active = computed({
  get: () => themeStore.theme,
  set: (theme) => themeStore.setTheme(theme),
});

const items = computed<DropdownMenuItem[][]>(() => [
  [
    {
      label: user.value?.name,
      description: user.value?.email,
      type: "label",
      slot: "user" as const,
      ui: {
        itemDescription: "font-normal text-xs",
      },
    },
  ],
  [
    {
      label: "Theme",
      icon:
        active.value === "light"
          ? AppIcons.lightMode
          : active.value === "dark"
            ? AppIcons.darkMode
            : AppIcons.systemMode,
      children: [
        {
          label: "Light",
          value: "light",
          icon: AppIcons.lightMode,
          onClick: () => themeStore.setTheme("light"),
          active: active.value === "light",
        },
        {
          label: "Dark",
          value: "dark",
          icon: AppIcons.darkMode,
          onClick: () => themeStore.setTheme("dark"),
          active: active.value === "dark",
        },
        {
          label: "System",
          value: "system",
          icon: AppIcons.systemMode,
          onClick: () => themeStore.setTheme("system"),
          active: active.value === "system",
        },
      ],
    },
    {
      label: "My Plan",
      icon: AppIcons.billing,
      onClick: () => modalStore.onOpen("my-plan"),
    },
    {
      label: "Settings",
      icon: AppIcons.settings,
      onClick: () => modalStore.onOpen("settings"),
    },
  ],

  [
    {
      label: "Log out",
      icon: AppIcons.logout,
      onClick: () => auth.signOut(),
    },
  ],
]);
</script>

<template>
  <UDropdownMenu v-model:open="isOpen" :items="items" :content="{ side: 'right', align: 'end', sideOffset: 8 }">
    <UNavigationMenu
      orientation="vertical"
      class="w-full"
      :items="[
        { label: user?.name, subscriptionPlan: user?.subscriptionPlan.name, uAvatar: user?.image, active: isOpen },
      ]"
    >
      <template #item="{ item }">
        <div class="flex items-center gap-2 w-full">
          <UserAvatar :name="item.label" :image="item.uAvatar" />
          <div class="grid text-left text-sm leading-tight">
            <span class="truncate font-medium text-default">{{ item.label }}</span>
            <span class="text-muted truncate text-xs">{{ item.subscriptionPlan }}</span>
          </div>
        </div>
      </template>
    </UNavigationMenu>

    <template #user-leading>
      <UserAvatar :name="user?.name" :image="user?.image" class="mr-1.5 size-8" />
    </template>
  </UDropdownMenu>
</template>
