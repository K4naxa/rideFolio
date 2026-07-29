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
import Badge from "@/components/ui/badge/Badge.vue";
import { useGroupSummaries } from "@/lib/queries/groups/group-queries";
import { useModalStore } from "@/stores/modal";
import { computed, ref } from "vue";
import { getGroupMemberRoleLabel } from "@repo/validation";

const { data: groups, isLoading, isError } = useGroupSummaries();
const modalStore = useModalStore();

const isOpen = ref(false);

function handleCreateGroupClick() {
  modalStore.onOpen("group");
  isOpen.value = false;
}

const emit = defineEmits<{
  (e: "navigation"): void;
}>();

function handleGroupClick() {
  isOpen.value = false;
  emit("navigation");
}

const groupsDescription = computed(() =>
  groups.value ? groups.value.map((group) => group.name).join(", ") : "Create your first group",
);
</script>

<template>
  <UDrawer v-model:open="isOpen" title="Groups">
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

    <template #body>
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
      <ul
        v-else-if="groups.length > 0"
        class="scrollbar-none flex max-h-[60vh] flex-col gap-1 overflow-x-hidden overflow-y-auto overscroll-contain divide-y"
      >
        <RouterLink
          v-for="group in groups"
          :key="group.id"
          :to="`/groups/${group.id}`"
          class="w-full gap-4 text-left flex items-start py-2.5"
          @click="handleGroupClick"
        >
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <p class="truncate font-medium">{{ group.name }}</p>
              <Badge variant="secondary" class="shrink-0 text-2xs ml-auto">
                {{ getGroupMemberRoleLabel(group.userRole) }}
              </Badge>
            </div>

            <p v-if="group.description" class="text-muted mt-0.5 text-xs">
              {{ group.description }}
            </p>

            <div class="mt-2 flex items-center gap-3">
              <UAvatarGroup v-if="group.memberPreview.length" max="4">
                <UAvatar
                  v-for="member in group.memberPreview"
                  :src="member.image?.thumbnail.url"
                  :key="member.id"
                  :alt="member.name"
                  color="primary"
                  class=""
                  size="xs"
                />
                <UAvatar
                  :src="undefined"
                  v-if="group.memberPreview.length < group.memberCount"
                  :alt="`+ ${group.memberCount - group.memberPreview.length}`"
                />
              </UAvatarGroup>

              <div class="flex ml-2">
                <AppMonoLabel class="text-muted flex items-center gap-1 text-xs">
                  {{ group.memberCount }}
                  Members
                </AppMonoLabel>

                <AppMonoLabel class="text-muted flex items-center gap-1 text-xs beforeDot">
                  {{ group.vehicleCount }}
                  Vehicles
                </AppMonoLabel>
              </div>
            </div>
          </div>

          <Icon name="chevronRight" class="text-muted mt-0.5 size-5 shrink-0" />
        </RouterLink>
      </ul>
    </template>

    <template #footer>
      <UButton
        variant="solid"
        label="+ Create a group"
        class="justify-center"
        color="primary"
        size="xl"
        @click="handleCreateGroupClick"
      />
      <AppMonoLabel class="text-center"> Collaborate with other people </AppMonoLabel>
    </template>
  </UDrawer>
</template>
