<script setup lang="ts">
import { computed, ref, watch } from "vue";

import { Dialog, DialogScrollContent } from "@/components/ui/dialog";
import { useIsMobile } from "@/lib/composables/useMediaQuery";
import { useCurrentUser } from "@/lib/composables/useCurrentUser";
import { useModalStore } from "@/stores/modal";
import Icon from "@/components/icons/Icon.vue";
import { twMerge } from "tailwind-merge";
import AccountTab from "@/modals/Settings/tabs/AccountTab.vue";
import StorageUsageTab from "@/modals/Settings/tabs/StorageUsageTab.vue";
import SessionsTab from "@/modals/Settings/tabs/SessionsTab.vue";
import PreferencesTab from "@/modals/Settings/tabs/PreferencesTab.vue";
import Avatar from "@/components/ui/avatar/Avatar.vue";
import AvatarImage from "@/components/ui/avatar/AvatarImage.vue";
import AvatarFallback from "@/components/ui/avatar/AvatarFallback.vue";
import { getInitials } from "@/lib/utils";
import { settingTabs } from "@/modals/Settings/SettingTypes.ts";
import MobileSettingsNav from "@/modals/Settings/components/MobileSettingsNav.vue";

// Responsive check
const isMobile = useIsMobile();
const user = useCurrentUser();
const modalStore = useModalStore();
const isOpen = computed(() => modalStore.isOpen && modalStore.type === "settings");

// Active tab tracking — null means mobile menu view
const activeTab = ref<string | null>(null);

const activeTabData = computed(() => settingTabs.find((t) => t.id === activeTab.value));

// Set an active tab
function setActiveTab(tabId: string) {
  activeTab.value = tabId;
}

// Mobile: go back to menu
function goBackToMenu() {
  activeTab.value = null;
}

// When the dialog opens on mobile, show the menu first
function handleOpenChange(open: boolean) {
  if (!open) {
    modalStore.onClose();
    // Reset to menu view for next open on mobile
    if (isMobile.value) {
      activeTab.value = null;
    }
  }
}

watch(
  () => isOpen.value,
  () => {
    if (!isOpen.value) return;

    if (isMobile.value) {
      activeTab.value = null;
    } else {
      activeTab.value = "preferences";
    }
  },
);
</script>

<template>
  <Dialog :open="isOpen" @update:open="handleOpenChange">
    <DialogScrollContent class="w-full max-w-5xl gap-0 overflow-hidden md:h-[min(48rem,85vh)]" noPadding>
      <div class="flex h-full flex-col">
        <!-- ==================== MOBILE LAYOUT ==================== -->
        <template v-if="isMobile">
          <!-- Mobile: Menu View (no active tab selected) -->
          <MobileSettingsNav @select-tab="setActiveTab" v-if="activeTab === null" />

          <!-- Mobile: Detail View (active tab selected) -->
          <div v-else class="flex h-full flex-col">
            <!-- Sticky back header -->
            <div class="sticky top-0 z-10 border-b py-3">
              <div class="flex items-center gap-2">
                <button
                  @click="goBackToMenu"
                  class="hover:bg-muted grid size-8 place-items-center rounded-lg transition-colors"
                  aria-label="Back to settings menu"
                >
                  <Icon name="arrowLeft" class="size-4" />
                </button>
                <span class="text-sm font-medium">{{ activeTabData?.label }}</span>
              </div>
            </div>

            <!-- Tab content (scrollable) -->
            <div class="flex-1 overflow-y-auto p-5 pb-8">
              <AccountTab v-if="activeTab === 'account'" />
              <PreferencesTab v-else-if="activeTab === 'preferences'" />
              <SessionsTab v-else-if="activeTab === 'sessions'" />
              <StorageUsageTab v-else-if="activeTab === 'storage'" />
            </div>
          </div>
        </template>

        <!-- ==================== DESKTOP LAYOUT ==================== -->
        <template v-else>
          <div class="flex flex-1 overflow-hidden">
            <!-- Desktop Sidebar -->
            <div class="bg-card flex w-56 shrink-0 flex-col border-r lg:w-60">
              <!-- User identity -->
              <div class="border-b px-4 py-5 lg:px-5">
                <div class="flex items-center gap-3">
                  <Avatar class="size-9 rounded-lg">
                    <AvatarImage
                      v-if="user.currentUser.value?.image"
                      :src="user.currentUser.value?.image"
                      :alt="user.currentUser.value?.name"
                    />
                    <AvatarFallback class="bg-primary/12 text-primary rounded-lg text-xs font-semibold">
                      {{ getInitials(user.currentUser.value?.name) }}
                    </AvatarFallback>
                  </Avatar>
                  <div class="min-w-0">
                    <p class="text-foreground truncate text-sm leading-tight font-medium">
                      {{ user.currentUser.value?.name }}
                    </p>
                    <p class="text-muted-foreground truncate text-xs">
                      {{ user.currentUser.value?.email }}
                    </p>
                  </div>
                </div>
              </div>

              <!-- Nav items -->
              <nav class="flex flex-col gap-0.5 px-2 py-3 lg:px-3">
                <button
                  v-for="tab in settingTabs"
                  :key="tab.id"
                  @click="setActiveTab(tab.id)"
                  :class="
                    twMerge(
                      'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors',
                      activeTab === tab.id
                        ? 'sidebar-active-item font-medium'
                        : 'text-muted-foreground hover:bg-sidebar-accent hover:text-foreground',
                    )
                  "
                >
                  <Icon :name="tab.icon" :class="twMerge('size-4 shrink-0')" />
                  {{ tab.label }}
                </button>
              </nav>
            </div>

            <!-- Main Content Area -->
            <div class="scrollArea flex-1 overflow-y-auto p-6 lg:p-8">
              <AccountTab v-if="activeTab === 'account'" />
              <PreferencesTab v-else-if="activeTab === 'preferences'" />
              <SessionsTab v-else-if="activeTab === 'sessions'" />
              <StorageUsageTab v-else-if="activeTab === 'storage'" />
            </div>
          </div>
        </template>
      </div>
    </DialogScrollContent>
  </Dialog>
</template>
