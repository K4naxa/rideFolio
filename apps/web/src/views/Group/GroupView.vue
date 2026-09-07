<script setup lang="ts">
import { useCurrentGroup } from "@/lib/composables/useCurrentGroup";
import { useGroupDetails } from "@/lib/queries/groups/group-queries";
import { computed, ref } from "vue";
import GroupManagementDropdown from "./components/GroupManagementDropdown.vue";
import Icon from "@/components/icons/Icon.vue";
import {
  getGroupInviteStateLabel,
  getGroupMemberRoleLabel,
  GROUP_MEMBER_ROLES,
  type GroupMember,
  type GroupMemberRoleCode,
} from "@repo/validation";
import Button from "@/components/ui/button/Button.vue";
import Select from "@/components/ui/select/Select.vue";
import SelectTrigger from "@/components/ui/select/SelectTrigger.vue";
import SelectValue from "@/components/ui/select/SelectValue.vue";

import { capitalize } from "@/lib/utils";
import Badge from "@/components/ui/badge/Badge.vue";

import GroupErrorState from "./components/GroupErrorState.vue";
import CardDescription from "@/components/ui/card/CardDescription.vue";
import VehicleItem from "@/components/vehicles/VehicleItem.vue";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Spinner } from "@/components/ui/spinner";
import {
  useGroupInviteCancel,
  useGroupMemberRemove,
  useGroupRemoveVehicle,
  useGroupUpdateUserRole,
} from "@/lib/queries/groups/group-mutations";

import { PlusIcon } from "@lucide/vue";

import GroupAddVehicleForm from "./components/GroupAddVehicleForm.vue";
import GroupSendInviteModal from "./components/GroupSendInviteModal.vue";
import Label from "@/components/ui/label/Label.vue";
import { useTimeAgoIntl } from "@vueuse/core";
import ScrollableNav from "@/components/ui/ScrollableNav.vue";
import ResponsiveDropdown from "@/components/forms/ResponsiveDropdown.vue";
import { useIsMobile } from "@/lib/composables/useMediaQuery";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import UserAvatar from "@/components/ui/UserAvatar.vue";

import AlertDialog from "@/components/AlertDialog.vue";
import { AppIcons } from "@/assets/AppIcons.ts";
import { useToast } from "@nuxt/ui/composables";

const isMobile = useIsMobile();
const toast = useToast();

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

const showInviteModal = ref(false);

const showRoleUpdateAlert = ref(false);
const pendingRoleUpdate = ref<{ userId: string; role: GroupMemberRoleCode } | null>(null);

const showAddVehicleModal = ref(false);
const showRemoveVehicleAlert = ref(false);
const pendingVehicleRemoval = ref<{ groupId: string; vehicleId: string } | null>(null);

const showRemoveMemberAlert = ref(false);
const pendingMemberRemoval = ref<{ member: GroupMember; groupId: string } | null>(null);

function handleUpdateRoleClick(userId: string, role: GroupMemberRoleCode) {
  console.log("handleUpdateRoleClick", userId, role);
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
</script>

<template>
  <UContainer>
    <!-- Loading State -->
    <div v-if="isLoading" class="flex flex-col items-center py-20">
      <Spinner class="text-muted size-8" />
    </div>

    <!-- Error State -->
    <GroupErrorState v-else-if="isError" />

    <!-- Main Content -->
    <div v-else-if="data" class="gaps-md flex w-full flex-col">
      <header class="mb-4 flex justify-between gap-4">
        <div class="min-w-0">
          <h1 class="truncate">{{ data.name }}</h1>
          <CardDescription v-if="data.description">{{ data.description }}</CardDescription>
        </div>
        <div class="flex shrink-0 items-center gap-4">
          <Badge variant="secondary" class="hidden md:inline-flex">
            {{ getGroupMemberRoleLabel(data.userRole) }}
          </Badge>
          <GroupManagementDropdown :details="data" />
        </div>
      </header>

      <div class="gaps-lg flex flex-col">
        <!-- ── Members ──────────────────────────────────────────── -->
        <section>
          <div class="mb-3 flex items-center justify-between gap-4">
            <h2 class="flex items-center gap-2"><Icon name="users" /> Members</h2>
            <Button
              v-if="canManageGroup"
              variant="outline"
              size="sm"
              @click="showInviteModal = true"
            >
              <Icon name="userPlus" class="mr-1.5" />
              Invite
            </Button>
          </div>

          <!-- ── Mobile: stacked member cards ── -->
          <ul v-if="isMobile" class="gaps-sm flex flex-col">
            <!-- Active members -->
            <li
              v-for="member in data?.members"
              :key="member.user.id"
              class="card gaps-sm flex flex-col px-4 py-3"
            >
              <div class="flex items-center gap-3">
                <UserAvatar :name="member.user.name" :image="member.user.image" />

                <div class="min-w-0 flex-1">
                  <p class="truncate font-medium">{{ member.user.name }}</p>
                  <p v-if="member.user.email" class="text-muted truncate text-xs">
                    {{ member.user.email }}
                  </p>
                </div>

                <!-- Mobile member actions -->
                <div v-if="canManageGroup && member.role !== 'OWNER'">
                  <Drawer v-slot="{ onOpenChange }">
                    <DrawerTrigger asChild>
                      <Button variant="ghost">
                        <Icon name="dotsVertical" />
                      </Button>
                    </DrawerTrigger>
                    <DrawerContent>
                      <template #floatingItem>
                        <div class="card flex flex-col gap-4 p-3">
                          <div class="flex items-center gap-3">
                            <UserAvatar :name="member.user.name" :image="member.user.image" />

                            <div class="min-w-0 flex-1">
                              <p class="truncate font-medium">{{ member.user.name }}</p>
                              <p v-if="member.user.email" class="text-muted truncate text-xs">
                                {{ member.user.email }}
                              </p>
                            </div>
                          </div>

                          <div class="flex items-center gap-2 text-sm">
                            <span class="text-muted text-sm font-medium">Joined:</span>
                            {{
                              new Date(member.createdAt).toLocaleDateString(undefined, {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })
                            }}
                          </div>
                        </div>
                      </template>
                      <DrawerHeader> <DrawerTitle> Member actions </DrawerTitle></DrawerHeader>
                      <div>
                        <Drawer v-slot="{ onOpenChange: onRoleDrawerOpenChange }">
                          <DrawerTrigger asChild>
                            <Button variant="menu" class="justify-between">
                              <span class="flex items-center gap-2.5"
                                ><Icon name="user" /> Update role</span
                              >
                              <span class="text-sm">{{ capitalize(member.role) }}</span>
                            </Button>
                          </DrawerTrigger>
                          <DrawerContent>
                            <DrawerHeader>
                              <DrawerTitle> Update role </DrawerTitle>
                              <DrawerDescription>
                                Update the role of the member.
                              </DrawerDescription>
                            </DrawerHeader>
                            <div>
                              <Button
                                v-for="role in Object.values(GROUP_MEMBER_ROLES).filter(
                                  (r) => r.code !== 'OWNER' || data?.userRole === 'OWNER',
                                )"
                                :key="role.code"
                                variant="menu"
                                class="justify-between"
                                @click="
                                  handleUpdateRoleClick(
                                    member.user.id,
                                    role.code as GroupMemberRoleCode,
                                  );
                                  onRoleDrawerOpenChange(false);
                                  onOpenChange(false);
                                "
                              >
                                {{ role.label }}
                                <Icon name="check" v-if="member.role === role.code" />
                              </Button>
                            </div>
                          </DrawerContent>
                        </Drawer>
                        <Button
                          variant="menu"
                          @click="
                            showRemoveMemberAlert = true;
                            pendingMemberRemoval = { member, groupId: data.id };
                            onOpenChange(false);
                          "
                        >
                          <Icon name="logout" /> Remove member
                        </Button>
                      </div>
                    </DrawerContent>
                  </Drawer>
                </div>
              </div>
            </li>

            <!-- Pending invites (mobile) -->
            <li
              v-for="invite in data?.invites"
              :key="invite.id"
              class="card gaps-sm flex flex-col px-4 py-3"
            >
              <div class="flex items-center gap-3">
                <UserAvatar :name="invite.email" />

                <div class="min-w-0 flex-1">
                  <p class="text-muted truncate text-sm">{{ invite.email }}</p>
                </div>
                <div v-if="canManageGroup">
                  <ResponsiveDropdown
                    title="Invite actions"
                    description="Manage invite"
                    :items="[
                      {
                        label: 'Cancel Invite',
                        icon: 'close',
                        action: () => cancelGroupInvite(invite.id),
                      },
                    ]"
                  >
                    <template #trigger>
                      <Button variant="ghost" size="icon" class="h-8 w-8 shrink-0"
                        ><Icon name="dotsVertical"
                      /></Button>
                    </template>
                  </ResponsiveDropdown>
                </div>
              </div>
              <div class="flex items-center justify-between gap-2">
                <Badge variant="secondary" class="text-xs">{{
                  getGroupMemberRoleLabel(invite.roleToGrant)
                }}</Badge>
                <Badge variant="muted" class="text-xs"
                  >{{ getGroupInviteStateLabel(invite.state) }}…</Badge
                >
              </div>
            </li>

            <li v-if="!data?.members?.length && !data?.invites?.length">
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <Icon name="users" />
                  </EmptyMedia>
                  <EmptyTitle>No members yet</EmptyTitle>
                  <EmptyDescription>Invite people to collaborate in this group.</EmptyDescription>
                </EmptyHeader>
              </Empty>
            </li>
          </ul>

          <!-- ── Desktop: table layout ── -->
          <ScrollableNav v-else>
            <ul class="flex w-full min-w-fit flex-col divide-y overflow-hidden rounded border">
              <li
                :class="[
                  canManageGroup
                    ? 'grid-cols-[2rem_minmax(15rem,1fr)_7rem_9rem_3rem]'
                    : 'grid-cols-[2rem_minmax(12rem,1fr)_9rem]',
                ]"
                class="bg-elevated text-muted gaps-md grid min-w-fit px-3 py-1.5"
              >
                <div />
                <Label class="py-1 text-sm">User</Label>
                <Label v-if="canManageGroup" class="py-1 text-sm">Joined</Label>
                <Label class="py-1 text-sm">Role</Label>
                <div v-if="canManageGroup" class="w-6" />
              </li>

              <!-- Members rows -->
              <li
                v-for="member in data?.members"
                :key="member.user.id"
                class="listHover gaps-md grid min-w-fit items-center px-3 py-2.5"
                :class="[
                  canManageGroup
                    ? 'grid-cols-[2rem_minmax(15rem,1fr)_7rem_9rem_3rem]'
                    : 'grid-cols-[2rem_minmax(12rem,1fr)_9rem]',
                ]"
              >
                <UserAvatar class="size-10" :name="member.user.name" :image="member.user.image" />

                <div>
                  <p>{{ member.user.name }}</p>
                  <p v-if="member.user.email" class="text-muted text-sm">{{ member.user.email }}</p>
                </div>

                <span v-if="canManageGroup" class="text-muted text-sm">
                  {{ useTimeAgoIntl(member.createdAt) }}
                </span>

                <div class="w-36">
                  <UDropdownMenu
                    v-if="canManageGroup"
                    title="Member role"
                    description="User role in the group, determines permissions"
                    trigger-class="text-sm"
                    :disabled="member.role === 'OWNER'"
                    value-key="value"
                    size="lg"
                    :items="
                      Object.values(GROUP_MEMBER_ROLES)
                        .filter((role) => role.code !== 'OWNER' || data?.userRole === 'OWNER')
                        .map((role) => ({
                          label: role.label,
                          description: role.description,
                          value: role.code,
                          disabled: member.role === 'OWNER',
                          variant: role.code === member.role ? 'subtle' : 'outline',
                          color: role.code === member.role ? 'primary' : undefined,
                          class: 'w-full',
                          onSelect: () =>
                            handleUpdateRoleClick(member.user.id, role.code as GroupMemberRoleCode),
                        }))
                    "
                    :modelValue="member.role"
                    placeholder="Role"
                  >
                    <UButton
                      variant="subtle"
                      color="neutral"
                      :label="capitalize(member.role)"
                      class="w-full justify-between"
                      :trailingIcon="AppIcons.chevronDown"
                    />
                  </UDropdownMenu>
                  <span v-else class="text-muted text-sm">
                    {{ getGroupMemberRoleLabel(member.role) }}
                  </span>
                </div>

                <div v-if="canManageGroup && member.role !== 'OWNER'">
                  <ResponsiveDropdown
                    title="Member actions"
                    description="Manage member"
                    :items="[
                      {
                        label: 'Remove Member',
                        icon: 'logout',
                        action: () => {
                          if (!data) return;
                          showRemoveMemberAlert = true;
                          pendingMemberRemoval = { member, groupId: data.id };
                        },
                      },
                    ]"
                  >
                    <template #trigger>
                      <Button variant="ghost" size="sm"><Icon name="dotsVertical" /></Button>
                    </template>
                    <template #header>
                      <div class="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                        <UserAvatar
                          class="size-10"
                          :name="member.user.name"
                          :image="member.user.image"
                        />

                        <div class="grid flex-1 text-left text-sm leading-tight">
                          <span class="truncate font-medium">{{ member?.user?.name }}</span>
                          <span class="text-muted truncate text-xs">{{ member?.user?.email }}</span>
                        </div>
                      </div>
                    </template>
                  </ResponsiveDropdown>
                </div>
              </li>

              <!-- Pending invite rows -->
              <li
                v-for="invite in data?.invites"
                :key="invite.id"
                class="listHover gaps-md grid min-w-fit grid-cols-[2rem_minmax(15rem,1fr)_7rem_9rem_3rem] items-center px-3 py-2.5"
              >
                <UserAvatar :name="invite.email" />

                <p class="text-muted text-sm">{{ invite.email }}</p>

                <Badge class="w-fit px-2 text-xs" variant="muted"
                  >{{ getGroupInviteStateLabel(invite.state) }}…</Badge
                >

                <div class="w-36">
                  <Select v-if="canManageGroup" disabled>
                    <SelectTrigger class="w-full">
                      <SelectValue
                        class="text-sm"
                        :placeholder="getGroupMemberRoleLabel(invite.roleToGrant)"
                      />
                    </SelectTrigger>
                  </Select>
                  <Badge v-else variant="outline" class="text-sm">
                    {{ getGroupMemberRoleLabel(invite.roleToGrant) }}
                  </Badge>
                </div>

                <div v-if="canManageGroup">
                  <ResponsiveDropdown
                    title="Invite actions"
                    description="Manage invite"
                    :items="[
                      {
                        label: 'Cancel Invite',
                        icon: 'close',
                        action: () => cancelGroupInvite(invite.id),
                      },
                    ]"
                  >
                    <template #trigger>
                      <Button variant="ghost" size="sm"><Icon name="dotsVertical" /></Button>
                    </template>
                  </ResponsiveDropdown>
                </div>
              </li>

              <!-- Desktop empty state row -->
              <li v-if="!data?.members?.length && !data?.invites?.length">
                <Empty>
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <Icon name="users" />
                    </EmptyMedia>
                    <EmptyTitle>No members yet</EmptyTitle>
                    <EmptyDescription>Invite people to collaborate in this group.</EmptyDescription>
                  </EmptyHeader>
                </Empty>
              </li>
            </ul>
          </ScrollableNav>
        </section>

        <!-- ── Vehicles ──────────────────────────────────────────── -->
        <section>
          <div class="mb-3 flex items-center justify-between gap-4">
            <h2 class="flex items-center gap-2"><Icon name="carFront" /> Vehicles</h2>
            <Button
              v-if="canManageGroup || data?.rules.membersCanAddVehicles"
              variant="outline"
              size="sm"
              type="button"
              @click="showAddVehicleModal = true"
            >
              <PlusIcon class="mr-1.5" />
              Add Vehicle
            </Button>
          </div>

          <!-- Vehicle list -->
          <ul v-if="data?.vehicles?.length" class="card flex flex-col divide-y overflow-hidden">
            <li
              v-for="{ vehicle } in data?.vehicles"
              :key="vehicle.id"
              class="group listHover flex items-center justify-between gap-4 px-3 py-2.5"
            >
              <VehicleItem :vehicle="vehicle" variant="small" />
              <Button
                class="shrink-0 opacity-100 transition-opacity duration-150 md:opacity-0 md:group-hover:opacity-100"
                v-if="canManageGroup || data?.rules.membersCanAddVehicles"
                variant="ghost"
                size="icon"
                @click="
                  showRemoveVehicleAlert = true;
                  pendingVehicleRemoval = { groupId: data.id, vehicleId: vehicle.id };
                "
              >
                <Icon name="trash" class="text-muted size-4" />
              </Button>
            </li>
          </ul>

          <!-- Vehicles empty state -->
          <Empty v-else>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Icon name="carFront" />
              </EmptyMedia>
              <EmptyTitle>No vehicles in this group</EmptyTitle>
              <EmptyDescription>Add a vehicle to start tracking it as a group.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        </section>
      </div>
    </div>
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
          <UserAvatar
            :name="pendingMemberRemoval?.member.user.name"
            :image="pendingMemberRemoval?.member.user.image"
          />

          <div class="grid flex-1 text-left text-sm leading-tight">
            <span class="truncate font-medium">{{ pendingMemberRemoval?.member.user.name }}</span>
            <span class="text-muted truncate text-xs">
              {{ pendingMemberRemoval?.member.user.email }}
            </span>
          </div>
        </div>
      </div>

      <div
        v-if="
          data?.vehicles.some(
            ({ vehicle }) => vehicle.owner.id === pendingMemberRemoval?.member.user.id,
          )
        "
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

  <!-- Invite Modal -->
  <GroupSendInviteModal v-if="data" v-model="showInviteModal" :group="data" />

  <!-- Add vehicles form -->
  <GroupAddVehicleForm v-if="data" v-model:open="showAddVehicleModal" :group="data" />
</template>
