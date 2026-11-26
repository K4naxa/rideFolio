<script setup lang="ts">
import { type Component, computed, shallowRef, watch } from "vue";

import { useIsMobile } from "@/lib/composables/useMediaQuery";
import { provideDrawerScope } from "@/lib/composables/useDrawerNesting.ts";
import { useUser } from "@/lib/queries/user/user-queries";
import { useModalStore } from "@/stores/modal";
import Icon, { type IconProps } from "@/components/icons/Icon.vue";
import UserAvatar from "@/components/ui/UserAvatar.vue";
import AnimatedSize from "@/components/ui/AnimatedSize.vue";
import { cn } from "@/lib/utils.ts";

import ProfileTab from "@/modals/Settings/tabs/accountTab/ProfileTab.vue";
import SignInSecurityTab from "@/modals/Settings/tabs/accountTab/SignInSecurityTab.vue";
import PlanTab from "@/modals/Settings/tabs/accountTab/PlanTab.vue";
import UsageTab from "@/modals/Settings/tabs/accountTab/UsageTab.vue";
import UnitsTab from "@/modals/Settings/tabs/UnitsTab.vue";
import AppearanceTab from "@/modals/Settings/tabs/AppearanceTab.vue";
import { AppIcons } from "@/assets/AppIcons.ts";

interface SettingTab {
  id: string;
  label: string;
  description: string;
  icon: IconProps["name"];
  component: Component;
}
interface SettingGroup {
  id: string;
  label: string;
  tabs: SettingTab[];
}

/*
  Account is who you are and what you pay for; Preferences is how the app
  behaves for you. Billing joins the Plan tab; Notifications and a Data &
  privacy group (export, delete account) slot in here when they exist —
  unbuilt tabs stay hidden.
*/
const settingGroups: SettingGroup[] = [
  {
    id: "account",
    label: "Account",
    tabs: [
      { id: "profile", label: "Profile", description: "Avatar & name", icon: "user", component: ProfileTab },
      {
        id: "security",
        label: "Sign-in & security",
        description: "Email, password, linked accounts & sessions",
        icon: "shieldCheck",
        component: SignInSecurityTab,
      },
      {
        id: "plan",
        label: "Plan",
        description: "Your plan & promo codes",
        icon: "billing",
        component: PlanTab,
      },
      {
        id: "usage",
        label: "Usage",
        description: "Vehicles & file storage",
        icon: "database",
        component: UsageTab,
      },
    ],
  },
  {
    id: "preferences",
    label: "Preferences",
    tabs: [
      {
        id: "units",
        label: "Units & region",
        description: "Units, currency & formats",
        icon: "preferences",
        component: UnitsTab,
      },
      {
        id: "appearance",
        label: "Appearance",
        description: "Theme for this device",
        icon: "lightMode",
        component: AppearanceTab,
      },
    ],
  },
];
const settingTabs = settingGroups.flatMap((group) => group.tabs);

const isMobile = useIsMobile();
// The tabs' edit dialogs open from inside this drawer on mobile and must nest in it.
provideDrawerScope(isMobile);
const { data: user } = useUser();
const modalStore = useModalStore();

const isOpen = computed({
  get: () => modalStore.isOpen && modalStore.type === "settings",
  set: (value: boolean) => {
    if (!value && modalStore.type === "settings") modalStore.onClose();
  },
});

// shallowRef: a deep ref would wrap each tab's component in a reactive proxy.
const activeTab = shallowRef<SettingTab | undefined>(undefined);

watch(
  () => isOpen.value,
  (newValue) => {
    if (newValue) {
      activeTab.value = isMobile.value ? undefined : settingTabs[0];
    }
  },
  { immediate: true },
);
</script>

<template>
  <UDrawer
    v-if="isMobile"
    v-model:open="isOpen"
    :title="activeTab?.label ?? 'Settings'"
    :description="activeTab?.description ?? 'Manage your account and preferences.'"
    handle-only
    :ui="{
      content: 'bottom-safe-area',
      container: 'gap-0 p-0',
      header: 'border-b border-default px-4 pb-3',
      body: 'p-0',
      overlay: 'bg-black/50 backdrop-blur-sm',
    }"
  >
    <template #title>
      <div v-if="activeTab" class="flex items-center gap-4">
        <button
          type="button"
          aria-label="Back to settings menu"
          class="hover:bg-muted grid size-8 place-items-center rounded-lg transition-colors"
          @click="activeTab = undefined"
        >
          <Icon name="arrowLeft" class="size-4" />
        </button>
        <span>{{ activeTab.label }}</span>
      </div>
      <span v-else>Settings</span>
    </template>

    <template #body>
      <AnimatedSize>
        <Transition name="fade" mode="out-in">
          <div v-if="activeTab === undefined" class="flex flex-col gap-5 px-4 py-3">
            <AppMenuList v-for="group in settingGroups" :key="group.id" :label="group.label">
              <AppMenuRow
                v-for="tab in group.tabs"
                :key="tab.id"
                :label="tab.label"
                :description="tab.description"
                :icon="tab.icon"
                @click="activeTab = tab"
              />
            </AppMenuList>
          </div>

          <div v-else :key="activeTab.id" class="px-4 pt-4 pb-6">
            <component :is="activeTab.component" />
          </div>
        </Transition>
      </AnimatedSize>
    </template>
  </UDrawer>

  <UModal
    v-else
    v-model:open="isOpen"
    title="Settings"
    description="Manage your account and preferences."
    :close="false"
    :ui="{
      content: 'w-full max-w-5xl gap-0 overflow-hidden md:h-[min(48rem,85vh)]',
      header: 'sr-only',
      body: 'p-0 sm:p-0',
      overlay: 'bg-black/30 backdrop-blur-sm',
    }"
  >
    <template #body>
      <div class="flex h-full flex-1">
        <!-- Sidebar -->
        <div class="bg-elevated flex w-56 shrink-0 flex-col border-r lg:w-60">
          <div class="border-b px-4 py-5 lg:px-5">
            <div class="flex items-center gap-3">
              <UserAvatar :name="user?.name" :image="user?.image" />
              <div class="min-w-0">
                <p class="text-default truncate text-sm leading-tight font-medium">
                  {{ user?.name }}
                </p>
                <p class="text-muted truncate text-xs">
                  {{ user?.email }}
                </p>
              </div>
            </div>
          </div>

          <nav aria-label="Settings sections" class="flex flex-col gap-5 px-2 py-4 lg:px-3">
            <div
              v-for="group in settingGroups"
              :key="group.id"
              role="group"
              :aria-labelledby="`settings-group-${group.id}`"
              class="flex flex-col gap-0.5"
            >
              <AppMonoLabel :id="`settings-group-${group.id}`" class="px-2.5 pb-1.5">
                {{ group.label }}
              </AppMonoLabel>
              <button
                v-for="tab in group.tabs"
                :key="tab.id"
                type="button"
                :aria-current="activeTab?.id === tab.id ? 'page' : undefined"
                :class="
                  cn(
                    'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors',
                    activeTab?.id === tab.id
                      ? 'sidebar-active-item font-medium'
                      : 'text-muted hover:bg-elevated-hover hover:text-default',
                  )
                "
                @click="activeTab = tab"
              >
                <Icon :name="tab.icon" class="size-4 shrink-0" />
                {{ tab.label }}
              </button>
            </div>
          </nav>
        </div>

        <!-- Section content -->
        <div class="scrollArea relative flex-1 overflow-y-auto p-6 lg:p-8">
          <UButton
            color="neutral"
            variant="ghost"
            :icon="AppIcons.close"
            aria-label="Close settings"
            class="absolute top-3 right-3 z-10"
            @click="isOpen = false"
          />
          <section v-if="activeTab">
            <header class="mb-8">
              <h2 class="text-default text-xl font-semibold">{{ activeTab.label }}</h2>
            </header>
            <component :is="activeTab.component" />
          </section>
        </div>
      </div>
    </template>
  </UModal>
</template>
