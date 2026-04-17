<script setup lang="ts">
import { computed, ref, watch } from "vue";

import { Dialog, DialogDescription, DialogHeader, DialogScrollContent, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { useIsMobile } from "@/lib/composables/useMediaQuery";
import { useCurrentUser } from "@/lib/composables/useCurrentUser";
import { useModalStore } from "@/stores/modal";
import Icon, { type IconProps } from "@/components/icons/Icon.vue";
import UserAvatar from "@/components/ui/UserAvatar.vue";
import AnimatedSize from "@/components/ui/AnimatedSize.vue";
import { cn } from "@/lib/utils.ts";

import AccountTab from "@/modals/Settings/tabs/accountTab/AccountTab.vue";
import SessionsTab from "@/modals/Settings/tabs/SessionsTab.vue";
import PreferencesTab from "@/modals/Settings/tabs/PreferencesTab.vue";
import ConnectionsTab from "@/modals/Settings/tabs/ConnectionsTab.vue";

interface SettingTab {
  id: string;
  label: string;
  description: string;
  icon: IconProps["name"];
}
const settingTabs: SettingTab[] = [
  {
    id: "preferences",
    label: "Preferences",
    description: "Units, currency & display",
    icon: "preferences",
  },
  {
    id: "account",
    label: "Account",
    description: "Profile, email & password",
    icon: "user",
  },
  {
    id: "sessions",
    label: "Sessions",
    description: "Devices & active logins",
    icon: "key",
  },
  {
    id: "connections",
    label: "Linked accounts",
    description: "Manage your linked accounts",
    icon: "link",
  },
] as const;

const isMobile = useIsMobile();
const { user } = useCurrentUser();
const modalStore = useModalStore();

const isOpen = computed(() => modalStore.isOpen && modalStore.type === "settings");

function handleOpenChange(value: boolean) {
  if (!value && modalStore.type === "settings") modalStore.onClose();
}

const activeTab = ref<SettingTab | undefined>(undefined);

watch(
  () => isOpen.value,
  (newValue) => {
    if (newValue) {
      if (isMobile.value) {
        activeTab.value = undefined;
      } else {
        activeTab.value = settingTabs[0];
      }
    }
  },
  { immediate: true },
);
</script>

<template>
  <Drawer :open="isOpen" @update:open="handleOpenChange" v-if="isMobile">
    <DrawerContent class="flex flex-col">
      <AnimatedSize>
        <Transition name="fade">
          <section v-if="activeTab === undefined">
            <DrawerHeader>
              <DrawerTitle>Settings</DrawerTitle>
              <DrawerDescription class="sr-only"> Manage account, preferences and sessions. </DrawerDescription>
            </DrawerHeader>
            <nav class="flex flex-col">
              <button
                v-for="tab in settingTabs"
                :key="tab.id"
                @click="activeTab = tab"
                class="hover:bg-sidebar-accent active:bg-muted flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors"
              >
                <div class="bg-primary/10 grid size-9 shrink-0 place-items-center rounded-lg">
                  <Icon :name="tab.icon" class="text-primary size-4.5" />
                </div>
                <div class="min-w-0 flex-1">
                  <p class="text-foreground text-sm font-medium">{{ tab.label }}</p>
                  <p class="text-muted-foreground text-xs">{{ tab.description }}</p>
                </div>
                <Icon name="chevronRight" class="text-muted-foreground/60 size-4 shrink-0" />
              </button>
            </nav>
          </section>

          <section v-else :key="activeTab.id">
            <DrawerHeader>
              <div class="flex items-center gap-4">
                <button
                  @click="activeTab = undefined"
                  aria-label="Back to settings menu"
                  class="hover:bg-muted grid size-8 place-items-center rounded-lg transition-colors"
                >
                  <Icon name="arrowLeft" class="size-4" />
                </button>
                <div>
                  <DrawerTitle>{{ activeTab.label }}</DrawerTitle>
                  <DrawerDescription class="sr-only">{{ activeTab.description }}</DrawerDescription>
                </div>
              </div>
            </DrawerHeader>
            <div class="px-4 pb-6">
              <PreferencesTab v-if="activeTab?.id === 'preferences'" />
              <AccountTab v-else-if="activeTab?.id === 'account'" />
              <SessionsTab v-else-if="activeTab?.id === 'sessions'" />
              <ConnectionsTab v-else-if="activeTab?.id === 'connections'" />
            </div>
          </section>
        </Transition>
      </AnimatedSize>
    </DrawerContent>
  </Drawer>

  <Dialog v-else :open="isOpen" @update:open="handleOpenChange">
    <DialogScrollContent class="w-full max-w-5xl gap-0 overflow-hidden md:h-[min(48rem,85vh)]" noPadding>
      <div class="flex h-full flex-1">
        <!-- Sidebar -->
        <div class="bg-card flex w-56 shrink-0 flex-col border-r lg:w-60">
          <div class="border-b px-4 py-5 lg:px-5">
            <div class="flex items-center gap-3">
              <UserAvatar :name="user?.name" :image="user?.image" />
              <div class="min-w-0">
                <p class="text-foreground truncate text-sm leading-tight font-medium">
                  {{ user?.name }}
                </p>
                <p class="text-muted-foreground truncate text-xs">
                  {{ user?.email }}
                </p>
              </div>
            </div>
          </div>

          <nav class="flex flex-col gap-0.5 px-2 py-3 lg:px-3">
            <button
              v-for="tab in settingTabs"
              :key="tab.id"
              @click="activeTab = tab"
              :class="
                cn(
                  'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors',
                  activeTab?.id === tab.id
                    ? 'sidebar-active-item font-medium'
                    : 'text-muted-foreground hover:bg-sidebar-accent hover:text-foreground',
                )
              "
            >
              <Icon :name="tab.icon" class="size-4 shrink-0" />
              {{ tab.label }}
            </button>
          </nav>
        </div>

        <!-- Section content -->
        <div class="scrollArea flex-1 overflow-y-auto p-6 lg:p-8">
          <section v-if="activeTab">
            <DialogHeader class="mb-8">
              <DialogTitle>{{ activeTab.label }}</DialogTitle>
              <DialogDescription class="sr-only">{{ activeTab.description }}</DialogDescription>
            </DialogHeader>
            <PreferencesTab v-if="activeTab.id === 'preferences'" />
            <AccountTab v-else-if="activeTab.id === 'account'" />
            <SessionsTab v-else-if="activeTab.id === 'sessions'" />
            <ConnectionsTab v-else-if="activeTab.id === 'connections'" />
          </section>
        </div>
      </div>
    </DialogScrollContent>
  </Dialog>
</template>
