<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";
import Button from "@/components/ui/button/Button.vue";
import Skeleton from "@/components/ui/skeleton/Skeleton.vue";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { useGroupsAll } from "@/lib/queries/groups/group-queries";
import { useModalStore } from "@/stores/modal";
import { computed, ref } from "vue";
import { AppIcons } from "@/assets/AppIcons.ts";

const { data: groups, isLoading, isError } = useGroupsAll();
const modalStore = useModalStore();

const isOpen = ref(false);

function handleCreateGroupClick() {
  modalStore.onOpen("group");
  isOpen.value = false;
}

defineEmits<{
  (e: "navigation"): void;
}>();

const groupsDescription = computed(() =>
  groups.value ? groups.value.map((group) => group.name).join(", ") : "Create your first group",
);
</script>

<template>
  <Drawer v-model:open="isOpen" title="Your Groups" description="Collaborate with other people">
    <DrawerTrigger asChild>
      <li class="flex gap-4 items-center group py-3">
        <div class="bg-primary/10 grid size-9 shrink-0 place-items-center rounded-lg">
          <Icon name="users" class="text-toned" />
        </div>
        <div class="flex flex-col">
          <span class="font-medium text-sm">Groups</span>
          <span class="text-muted text-xs truncate">
            {{ groupsDescription }}
          </span>
        </div>

        <div class="flex gap-2.5 items-center ml-auto">
          <span class="mono-data font-xs text-muted">{{ groups?.length ?? 0 }}</span>
          <Icon name="chevronRight" class="text-muted" />
        </div>
      </li>
    </DrawerTrigger>
    <DrawerContent>
      <DrawerHeader>
        <div class="flex items-start justify-between gap-4">
          <div>
            <h2 class="text-foreground text-lg font-semibold">Your Groups</h2>
            <p class="text-muted-foreground text-sm">Collaborate with other people</p>
          </div>
          <UButton
            variant="subtle"
            size="lg"
            class="bg-primary/10 text-brand grid shrink-0 place-items-center"
            aria-label="Create new group"
            @click="handleCreateGroupClick"
            :icon="AppIcons.plus"
          />
        </div>
      </DrawerHeader>

      <!-- Loading -->
      <div v-if="isLoading" class="flex flex-col gap-2 pb-2">
        <div v-for="i in 3" :key="i" class="flex items-center gap-4 rounded p-2">
          <Skeleton class="size-10 shrink-0 rounded-full" />
          <div class="flex-1">
            <Skeleton class="mb-2 h-4 w-28 rounded" />
            <Skeleton class="h-3 w-40 rounded" />
          </div>
        </div>
      </div>

      <!-- Error -->
      <div v-else-if="isError" class="flex flex-col items-center gap-3 px-6 py-10 text-center">
        <div class="bg-destructive/10 flex size-12 items-center justify-center rounded-full">
          <Icon name="alert" class="text-destructive size-6" />
        </div>
        <p class="text-foreground font-medium">Couldn't load groups</p>
        <p class="text-muted-foreground text-sm">Pull down to refresh or try again later.</p>
      </div>

      <!-- Empty -->
      <Empty v-else-if="!groups || groups.length === 0">
        <EmptyHeader>
          <EmptyMedia variant="icon" class="bg-primary/10 text-brand size-12">
            <Icon name="users" />
          </EmptyMedia>
          <EmptyTitle>No groups yet</EmptyTitle>
          <EmptyDescription>
            Groups let you share vehicles with family, coworkers, or fellow enthusiasts.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button class="mt-1" @click="handleCreateGroupClick">
            <Icon name="plus" class="size-4" />
            Create your first group
          </Button>
        </EmptyContent>
      </Empty>

      <!-- Groups list -->
      <div
        v-else-if="groups.length > 0"
        class="scrollbar-none flex max-h-[60vh] flex-col gap-1 overflow-x-hidden overflow-y-auto overscroll-contain pb-2"
      >
        <UButton
          color="neutral"
          v-for="group in groups"
          :key="group.id"
          :to="`/groups/${group.id}`"
          variant="link"
          activeColor="primary"
          size="xl"
          :label="group.name"
          @click="
            isOpen = false;
            $emit('navigation');
          "
          :trailing-icon="AppIcons.chevronRight"
          class="[&_svg]:size-5"
        >
          <div class="min-w-0 flex-1">
            <p class="truncate font-medium">{{ group.name }}</p>
          </div>
        </UButton>
      </div>
    </DrawerContent>
  </Drawer>
</template>
