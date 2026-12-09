<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { GROUP_MEMBER_ROLES, type GroupMemberRoleCode, type Notification } from "@repo/validation";
import { useToast } from "@nuxt/ui/composables";
import ResponsiveDialog from "@/components/ResponsiveDialog.vue";
import UserAvatar from "@/components/ui/UserAvatar.vue";
import VehicleMultiSelect from "@/components/vehicle-select/VehicleMultiSelect.vue";
import { useVehicleAccess } from "@/lib/composables/useVehicleAccess";
import { useNotificationMarkAsRead } from "@/lib/queries/notifications/notification-mutations";
import { useGroupAddVehicles, useGroupInviteAccept, useGroupInviteDeny } from "@/lib/queries/groups/group-mutations";
import { isResourceUnavailableError } from "@/lib/api";
import { AppIcons } from "@/assets/AppIcons.ts";

/**
 * Opened from a GROUP_INVITE notification. Two steps: join (or decline), then
 * optionally share your own vehicles with the group you just joined.
 */
const props = defineProps<{
  notification: Notification<"GROUP_INVITE">;
}>();

const open = defineModel<boolean>("open");

const toast = useToast();
const { ownedVehicles } = useVehicleAccess();
const { mutate: markAsRead } = useNotificationMarkAsRead();
const { mutateAsync: acceptInvite, isPending: isAccepting } = useGroupInviteAccept();
const { mutateAsync: denyInvite, isPending: isDenying } = useGroupInviteDeny();
const { mutateAsync: addVehiclesToGroup } = useGroupAddVehicles();

const meta = computed(() => props.notification.metadata);
// The notification metadata types the role as a plain string.
const role = computed(() => GROUP_MEMBER_ROLES[meta.value.roleToGrant as GroupMemberRoleCode]);

// Mirrors the API: admins can always add vehicles, members only when the group allows it.
const canAddVehicles = computed(() => meta.value.roleToGrant === "ADMIN" || meta.value.membersCanAddVehicles);

type Stage = "invite" | "vehicles";
const stage = ref<Stage>("invite");
const wasAccepted = ref(false);
const selectedIds = ref<string[]>([]);

watch(open, (isOpen) => {
  if (!isOpen) return;
  stage.value = "invite";
  wasAccepted.value = false;
  selectedIds.value = [];
});

/** Close first, then mark read — marking read can re-render the parent and unmount this dialog. */
function closeAndMarkRead() {
  open.value = false;
  markAsRead(props.notification.id);
}

function handleOpenChange(value: boolean | undefined) {
  if (value) return;
  // Once joined, the invite is settled even if they skip sharing vehicles.
  if (wasAccepted.value) closeAndMarkRead();
  else open.value = false;
}

async function handleAccept() {
  try {
    await acceptInvite(meta.value.inviteId);
    wasAccepted.value = true;
    if (canAddVehicles.value && ownedVehicles.value.length > 0) {
      stage.value = "vehicles";
    } else {
      toast.add({ title: `You joined ${meta.value.groupName}`, color: "success" });
      closeAndMarkRead();
    }
  } catch (error) {
    handleInviteError(error, "Couldn't join the group");
  }
}

async function handleDecline() {
  try {
    await denyInvite(meta.value.inviteId);
    toast.add({ title: "Invite declined" });
    closeAndMarkRead();
  } catch (error) {
    handleInviteError(error, "Couldn't decline the invite");
  }
}

// An admin can cancel the invite while it sits unread; the API then answers not-found.
function handleInviteError(error: unknown, title: string) {
  if (isResourceUnavailableError(error)) {
    toast.add({ title: "This invite is no longer available", color: "warning" });
    closeAndMarkRead();
    return;
  }
  toast.add({ title, description: "Try again in a moment.", color: "error", icon: AppIcons.error });
}

async function handleShare() {
  const count = selectedIds.value.length;
  if (count === 0) return;
  try {
    await addVehiclesToGroup({ groupId: meta.value.groupId, vehicleIds: selectedIds.value });
    toast.add({
      title: `Shared ${count} ${count === 1 ? "vehicle" : "vehicles"} with ${meta.value.groupName}`,
      color: "success",
    });
    closeAndMarkRead();
  } catch {
    toast.add({
      title: "Couldn't share vehicles",
      description: "Try again in a moment.",
      color: "error",
      icon: AppIcons.error,
    });
  }
}
</script>

<template>
  <ResponsiveDialog
    :open="open"
    @update:open="handleOpenChange"
    :title="stage === 'invite' ? 'Invitation' : meta.groupName"
    eyebrow="Group"
    eyebrow-class="text-primary bg-primary/10"
    icon="users"
  >
    <Transition name="fade" mode="out-in">
      <!-- ── Step 1: the invite ── -->
      <div v-if="stage === 'invite'" key="invite" class="flex flex-col gap-5">
        <div class="flex flex-col gap-2">
          <div class="mb-2 flex items-center gap-2">
            <UserAvatar :name="meta.sender.name" class="size-5 rounded-full" class-fallback="text-2xs" />
            <p class="text-sm text-muted">
              <span class="font-medium text-highlighted">{{ meta.sender.name }}</span> invited you to join
            </p>
          </div>
          <div class="flex flex-col gap-1">
            <h2 class="text-xl leading-tight font-semibold text-highlighted">{{ meta.groupName }}</h2>
            <p v-if="meta.groupDescription" class="text-sm text-muted">{{ meta.groupDescription }}</p>
          </div>
        </div>

        <!-- What joining means -->
        <ul class="divide-y divide-default rounded-lg border border-default text-sm">
          <li class="flex items-start gap-2.5 px-3 py-2.5">
            <UIcon name="i-lucide-user-plus" class="mt-0.5 size-4 shrink-0 text-muted" />
            <div>
              <P class="text-toned">
                You'll join as <span class="font-medium text-highlighted">{{ role?.label ?? "Member" }}</span>
              </P>
              <span class="text-toned" v-if="role">{{ role.description }}.</span>
            </div>
          </li>
          <li class="flex items-start gap-2.5 px-3 py-2.5">
            <UIcon name="i-lucide-car" class="mt-0.5 size-4 shrink-0 text-muted" />
            <p class="text-toned">
              {{
                canAddVehicles
                  ? "You can share your own vehicles with the group, and remove them whenever you like."
                  : "Only admins can add vehicles to this group."
              }}
            </p>
          </li>
        </ul>
      </div>

      <!-- ── Step 2: share vehicles ── -->
      <div v-else key="vehicles" class="flex flex-col gap-4">
        <div class="flex flex-col gap-2">
          <UBadge color="success" variant="soft" :icon="AppIcons.check" class="self-start rounded-full">
            You joined {{ meta.groupName }}
          </UBadge>
          <h2 class="text-lg leading-tight font-semibold text-highlighted">Share your vehicles?</h2>
          <p class="text-sm text-muted">
            Members will be able to see them and add logs. You can remove them from the group anytime.
          </p>
        </div>
        <VehicleMultiSelect
          v-model="selectedIds"
          :vehicles="ownedVehicles"
          placeholder="Select vehicles to share"
          title="Share vehicles"
          nested
        />
      </div>
    </Transition>

    <template #footer>
      <template v-if="stage === 'invite'">
        <UButton
          variant="ghost"
          color="neutral"
          label="Decline"
          :loading="isDenying"
          :disabled="isAccepting"
          @click="handleDecline"
        />
        <UButton
          color="primary"
          variant="solid"
          label="Join group"
          :loading="isAccepting"
          :disabled="isDenying"
          @click="handleAccept"
        />
      </template>
      <template v-else>
        <UButton variant="ghost" color="neutral" label="Not now" @click="handleOpenChange(false)" />
        <UButton
          :disabled="selectedIds.length === 0"
          loading-auto
          :label="
            selectedIds.length
              ? `Share ${selectedIds.length} ${selectedIds.length === 1 ? 'vehicle' : 'vehicles'}`
              : 'Share vehicles'
          "
          @click="handleShare"
        />
      </template>
    </template>
  </ResponsiveDialog>
</template>
