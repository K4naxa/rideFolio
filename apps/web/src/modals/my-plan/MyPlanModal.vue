<script setup lang="ts">
import { useModalStore } from "@/stores/modal.ts";
import { computed, ref, watch } from "vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import Icon, { type IconProps } from "@/components/icons/Icon.vue";
import { cn } from "@/lib/utils.ts";
import RedeemCodeTab from "@/modals/my-plan/tabs/RedeemCodeTab.vue";
import AnimatedSize from "@/components/ui/AnimatedSize.vue";
import { Dialog, DialogDescription, DialogHeader, DialogScrollContent, DialogTitle } from "@/components/ui/dialog";

const isMobile = useIsMobile();

const modalStore = useModalStore();
const isOpen = computed(() => modalStore.isOpen && modalStore.type === "my-plan");
function handleOpenChange(value: boolean) {
  if (!value && modalStore.type === "my-plan") modalStore.onClose();
}

type PlanTab = {
  id: string;
  label: string;
  description: string;
  icon: IconProps["name"];
  disabled?: boolean;
};
const myPlanTabs: PlanTab[] = [
  {
    id: "manage-subscription",
    label: "Subscription",
    description: "Upgrade / cancel your subscription",
    icon: "billing",
    disabled: true,
  },
  {
    id: "billing-history",
    label: "Billing History",
    description: "View your billing history",
    icon: "receipt",
    disabled: true,
  },
  {
    id: "redeem-code",
    label: "Redeem Code",
    description: "Redeem a code to gain benefits.",
    icon: "redeemCode",
  },
];

const activeTab = ref<PlanTab | undefined>(undefined);

watch(
  () => isOpen.value,
  (newValue) => {
    if (newValue) {
      if (isMobile.value) {
        activeTab.value = undefined;
      } else {
        activeTab.value = myPlanTabs[2];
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
              <DrawerTitle>My Plan</DrawerTitle>
              <DrawerDescription>Manage your subscription plan.</DrawerDescription>
            </DrawerHeader>
            <button
              v-for="tab in myPlanTabs"
              :key="tab?.id"
              @click="activeTab = tab"
              :disabled="tab.disabled"
              class="hover:bg-sidebar-accent active:bg-muted flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors disabled:opacity-50"
              :class="cn()"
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
          </section>

          <section v-else-if="activeTab.id === 'redeem-code'">
            <DrawerHeader>
              <div class="flex items-center gap-4">
                <button @click="activeTab = undefined">
                  <Icon name="arrowLeft" class="size-4" />
                </button>
                <div>
                  <DrawerTitle>{{ activeTab.label }}</DrawerTitle>
                  <DrawerDescription class="sr-only">{{ activeTab.description }}</DrawerDescription>
                </div>
              </div>
            </DrawerHeader>
            <div class="px-3.5">
              <RedeemCodeTab />
            </div>
          </section>
        </Transition>
      </AnimatedSize>
    </DrawerContent>
  </Drawer>

  <Dialog v-else :open="isOpen" @update:open="handleOpenChange">
    <DialogScrollContent class="w-full max-w-5xl gap-0 overflow-hidden md:h-[min(48rem,85vh)]" noPadding>
      <div class="flex h-full flex-1">
        <!--      Sidebar -->
        <div class="flex w-60 shrink-0 flex-col border-r px-3 py-3">
          <h2 class="mx-2 mb-4">My Plan</h2>
          <nav class="flex flex-col gap-0.5">
            <button
              v-for="tab in myPlanTabs"
              :key="tab.id"
              @click="activeTab = tab"
              :disabled="tab.disabled"
              class="disabled:opacity-50"
              :class="
                cn(
                  'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm',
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

        <!--        Section content -->
        <div class="flex-1 p-6 py-4">
          <section v-if="activeTab && activeTab.id === 'redeem-code'">
            <DialogHeader class="mb-8">
              <div class="flex items-center gap-4">
                <div>
                  <DialogTitle>{{ activeTab.label }}</DialogTitle>
                  <DialogDescription class="sr-only">{{ activeTab.description }}</DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <RedeemCodeTab />
          </section>
        </div>
      </div>
    </DialogScrollContent>
  </Dialog>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 200ms;
  inset: 0;
}

.fade-leave-active {
  position: absolute;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0%;
}
</style>
