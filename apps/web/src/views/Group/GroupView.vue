<script setup lang="ts">
import { useCurrentGroup } from "@/lib/composables/useCurrentGroup";
import { useGroupDetails } from "@/lib/queries/groups/group-queries";
import { computed, ref } from "vue";
import { type GroupMember, type GroupMemberRoleCode } from "@repo/validation";

import GroupErrorState from "./components/GroupErrorState.vue";
import VehicleItem from "@/components/vehicles/VehicleItem.vue";
import { Spinner } from "@/components/ui/spinner";
import {
  useGroupInviteCancel,
  useGroupMemberRemove,
  useGroupRemoveVehicle,
  useGroupUpdateUserRole,
} from "@/lib/queries/groups/group-mutations";

import GroupAddVehicleForm from "./components/GroupAddVehicleForm.vue";
import GroupWorkspace from "./components/GroupWorkspace.vue";
import UserAvatar from "@/components/ui/UserAvatar.vue";

import AlertDialog from "@/components/AlertDialog.vue";
import { AppIcons } from "@/assets/AppIcons.ts";
import { useToast } from "@nuxt/ui/composables";
import { useRouter } from "vue-router";
import { authClient } from "@/lib/authClient.ts";

/*
  GroupView owns every side effect: the query, the mutations, the confirm dialogs and the
  add-vehicle sheet. GroupWorkspace only lays the page out and emits intents (invite,
  remove member, …), so the layout can change without touching any of the behaviour.
*/
const router = useRouter();
const toast = useToast();
const session = authClient.useSession();
const currentUserId = computed(() => session.value?.data?.user?.id);

const { currentGroupId } = useCurrentGroup();
const { mutateAsync: cancelGroupInvite } = useGroupInviteCancel();
const { mutateAsync: updateRole } = useGroupUpdateUserRole();
const { mutateAsync: removeVehicleFromGroup } = useGroupRemoveVehicle();
const { mutateAsync: removeMemberFromGroup } = useGroupMemberRemove();
const { data, isLoading, isError } = useGroupDetails(computed(() => currentGroupId.value));

const canManageGroup = computed(() => {
  if (!data.value) return false;
  return ["OWNER", "ADMIN"].includes(data.value.userRole);
});
const canAddVehicles = computed(() => canManageGroup.value || Boolean(data.value?.rules.membersCanAddVehicles));

const showRoleUpdateAlert = ref(false);
const pendingRoleUpdate = ref<{ userId: string; role: GroupMemberRoleCode } | null>(null);

const showAddVehicleModal = ref(false);
const showRemoveVehicleAlert = ref(false);
const pendingVehicleRemoval = ref<{ groupId: string; vehicleId: string } | null>(null);

const showRemoveMemberAlert = ref(false);
const pendingMemberRemoval = ref<{ member: GroupMember; groupId: string } | null>(null);

function handleUpdateRoleClick(userId: string, role: GroupMemberRoleCode) {
  if (role === "OWNER") {
    pendingRoleUpdate.value = { userId, role };
    showRoleUpdateAlert.value = true;
  } else {
    handleRoleUpdate(userId, role);
  }
}

async function handleRoleUpdate(userId: string, role: GroupMemberRoleCode) {
  if (!currentGroupId.value) return;
  await updateRole(
    {
      groupId: currentGroupId.value,
      userId,
      role,
    },
    {
      onSuccess: () => {
        toast.add({
          title: "Role updated",
          color: "success",
          description: "User role updated successfully.",
        });
      },
      onError: () => {
        toast.add({
          title: "Failed to update role",
          icon: AppIcons.alert,
          color: "error",
          description: "Try again later.",
        });
      },
    },
  );
}

async function handleRemoveVehicle() {
  if (pendingVehicleRemoval.value) {
    await removeVehicleFromGroup(
      {
        groupId: pendingVehicleRemoval.value.groupId,
        vehicleId: pendingVehicleRemoval.value.vehicleId,
      },
      {
        onSuccess: () => {
          toast.add({
            title: "Vehicle removed",
            color: "success",
            description: "Vehicle removed from the group.",
          });
        },
        onError: () => {
          toast.add({
            title: "Failed to remove vehicle",
            icon: AppIcons.alert,
            color: "error",
            description: "Try again later.",
          });
        },
      },
    );
  }
  pendingVehicleRemoval.value = null;
}

async function handleRemoveMember() {
  if (pendingMemberRemoval.value) {
    await removeMemberFromGroup(
      {
        groupId: pendingMemberRemoval.value.groupId,
        userId: pendingMemberRemoval.value.member.user.id,
      },
      {
        onSuccess: () => {
          toast.add({
            title: "Member removed",
            color: "success",
            description: "Member removed from the group.",
          });
        },
        onError: () => {
          toast.add({
            title: "Failed to remove member",
            icon: AppIcons.alert,
            color: "error",
            description: "Try again later.",
          });
        },
      },
    );
  }
  pendingMemberRemoval.value = null;
}

function askRemoveVehicle(vehicleId: string) {
  if (!data.value) return;
  pendingVehicleRemoval.value = { groupId: data.value.id, vehicleId };
  showRemoveVehicleAlert.value = true;
}

function askRemoveMember(member: GroupMember) {
  if (!data.value) return;
  pendingMemberRemoval.value = { member, groupId: data.value.id };
  showRemoveMemberAlert.value = true;
}
</script>

<template>
  <UContainer class="max-w-wide py-4 sm:py-6">
    <div v-if="isLoading" class="flex flex-col items-center py-20">
      <Spinner class="text-muted size-8" />
    </div>

    <GroupErrorState v-else-if="isError" />

    <GroupWorkspace
      v-else-if="data"
      :group="data"
      :can-manage="canManageGroup"
      :can-add-vehicles="canAddVehicles"
      :current-user-id="currentUserId"
      @invite="router.push({ name: 'GroupInvite', params: { groupId: data.id } })"
      @add-vehicle="showAddVehicleModal = true"
      @remove-vehicle="askRemoveVehicle"
      @remove-member="askRemoveMember"
      @change-role="handleUpdateRoleClick"
      @cancel-invite="(inviteId: string) => cancelGroupInvite(inviteId)"
    />
  </UContainer>

  <AlertDialog
    v-model:open="showRoleUpdateAlert"
    title="Transfer group ownership"
    :onConfirm="
      () => {
        if (pendingRoleUpdate) {
          handleRoleUpdate(pendingRoleUpdate.userId, pendingRoleUpdate.role);
        }
        pendingRoleUpdate = null;
      }
    "
    confirmText="Transfer Ownership"
    confirmColor="primary"
  >
    <p>
      You are about to transfer ownership of this group
      <br />
      You will lose your admin privileges and the new owner will have full control over the group.
    </p>
  </AlertDialog>

  <AlertDialog
    title="Remove Member"
    confirmText="Remove Member"
    confirmColor="error"
    :onConfirm="handleRemoveMember"
    v-model:open="showRemoveMemberAlert"
  >
    <div class="gaps-md flex flex-col">
      <div class="space-y-2">
        <p>You are about to remove the following member:</p>
        <div class="flex items-center gap-2 rounded border px-1 py-1.5 text-left text-sm">
          <UserAvatar :name="pendingMemberRemoval?.member.user.name" :image="pendingMemberRemoval?.member.user.image" />

          <div class="grid flex-1 text-left text-sm leading-tight">
            <span class="truncate font-medium">{{ pendingMemberRemoval?.member.user.name }}</span>
            <span class="text-muted truncate text-xs">
              {{ pendingMemberRemoval?.member.user.email }}
            </span>
          </div>
        </div>
      </div>

      <div
        v-if="data?.vehicles.some(({ vehicle }) => vehicle.owner.id === pendingMemberRemoval?.member.user.id)"
        class="space-y-2"
      >
        <p>Removing the member will also remove their vehicles:</p>
        <ul class="max-h-48 space-y-2 overflow-y-auto rounded border">
          <li
            v-for="{ vehicle } in data?.vehicles.filter(
              (v) => v.vehicle.owner.id === pendingMemberRemoval?.member.user.id,
            )"
            :key="vehicle.id"
          >
            <VehicleItem :vehicle="vehicle" variant="small" />
          </li>
        </ul>
      </div>
    </div>
  </AlertDialog>

  <AlertDialog
    title="Remove Vehicle"
    confirmText="Remove Vehicle"
    confirmColor="error"
    :onConfirm="handleRemoveVehicle"
    v-model:open="showRemoveVehicleAlert"
  >
    <p>
      Are you sure you want to remove this vehicle from the group? <br />
      This will also remove all the data associated with
    </p>
  </AlertDialog>

  <!-- Add vehicles form -->
  <GroupAddVehicleForm v-if="data" v-model:open="showAddVehicleModal" :group="data" />
</template>
