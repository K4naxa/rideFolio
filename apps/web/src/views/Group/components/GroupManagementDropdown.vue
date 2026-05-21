<script setup lang="ts">
import ResponsiveDropdown from "@/components/forms/ResponsiveDropdown.vue";
import { useGroupDelete, useGroupLeave } from "@/lib/queries/groups/group-mutations";
import AlertDialog from "@/components/AlertDialog.vue";
import { useModalStore } from "@/stores/modal";
import type { GroupDetails } from "@repo/validation";
import { computed, type HTMLAttributes, ref } from "vue";
import { useRouter } from "vue-router";
import { useToast } from "@nuxt/ui/composables";
import { AppIcons } from "@/assets/AppIcons.ts";

interface GroupManagementDropdownProps {
  details: GroupDetails | undefined;
  class?: HTMLAttributes["class"];
}

const router = useRouter();
const modalStore = useModalStore();
const props = defineProps<GroupManagementDropdownProps>();
const isDeleteModalOpen = ref(false);
const isLeaveModalOpen = ref(false);

const canManageGroup = computed(() => {
  return props.details?.userRole === "OWNER" || props.details?.userRole === "ADMIN";
});
const canDeleteGroup = computed(() => {
  return props.details?.userRole === "OWNER";
});
const canLeaveGroup = computed(() => {
  return props.details?.userRole !== "OWNER";
});

const { mutateAsync: deleteGroup } = useGroupDelete();
const { mutateAsync: leaveGroup } = useGroupLeave();
const toast = useToast();

function handleDeleteGroup() {
  if (!props.details) return;
  const groupId = props.details.id;

  deleteGroup(groupId, {
    onSuccess: () => {
      toast.add({
        title: "Group deleted successfully.",
        color: "success",
      });
      router.push("/dashboard");
    },
    onError: (error) => {
      toast.add({
        title: "Failed to delete the group",
        description: "Something went wrong, please try again later.",
        color: "error",
        icon: AppIcons.error,
      });
      console.error("Error deleting group: ", error);
    },
  });
}

function handleLeaveGroup() {
  if (!props.details) return;
  const groupId = props.details.id;

  leaveGroup(groupId, {
    onSuccess: () => {
      toast.add({
        title: "You have left the group successfully.",
        color: "success",
      });
      router.push("/dashboard");
    },
    onError: (error) => {
      toast.add({
        title: "Failed to leave the group",
        description: "Something went wrong, please try again later.",
        color: "error",
        icon: AppIcons.error,
      });
      console.error("Error leaving group: ", error);
    },
  });
}

function handleEditGroup() {
  if (!props.details) return;
  const groupId = props.details.id;

  modalStore.onOpen("group", groupId);
}
</script>

<template>
  <ResponsiveDropdown
    :trigger-class="props.class"
    :items="[
      {
        label: 'Edit Group',
        icon: 'edit',
        action: handleEditGroup,
        hidden: !canManageGroup,
      },
      {
        label: 'Delete Group',
        icon: 'trash',
        action: () => (isDeleteModalOpen = true),
        hidden: !canDeleteGroup,
      },
      {
        label: 'Leave Group',
        icon: 'logout',
        action: () => (isLeaveModalOpen = true),
        hidden: !canLeaveGroup,
      },
    ]"
  >
    <template #header>
      <div>
        <h1>{{ props.details?.name }}</h1>
        <p class="text-muted-foreground text-sm">{{ props.details?.description }}</p>
      </div>
    </template>
  </ResponsiveDropdown>

  <AlertDialog
    :onConfirm="handleDeleteGroup"
    v-model:open="isDeleteModalOpen"
    title="Group Deletion"
    confirmText="Delete"
    confirmColor="error"
  >
    <p>
      Are you sure you want to delete the following group: <strong>{{ props.details?.name }}</strong>
    </p>

    <p class="">This action cannot be undone.</p>
  </AlertDialog>

  <AlertDialog
    v-model:open="isLeaveModalOpen"
    :onConfirm="handleLeaveGroup"
    title="Leave Group"
    confirmText="Leave"
    confirmColor="error"
  >
    <p>
      Are you sure you want to leave the following group: <strong>{{ props.details?.name }}</strong>
    </p>

    <p class="">You will lose access to shared resources in this group.</p>
  </AlertDialog>
</template>
