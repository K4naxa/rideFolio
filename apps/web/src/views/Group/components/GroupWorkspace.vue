<script setup lang="ts">
/**
 * The group page layout. Vehicles are the work surface, since sharing them is what a group
 * is for: a card grid with photos, like the dashboard's. People and the group's rules sit in
 * a sticky side panel on desktop. On phones a segmented control switches between Vehicles
 * and Members, so each gets the whole screen instead of being stacked under the other.
 *
 * Layout only: every action is emitted to GroupView, which owns the mutations and dialogs.
 */
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import { AppIcons } from "@/assets/AppIcons.ts";
import { formatDate } from "@/lib/utils/date.ts";
import { useIsMobile } from "@/lib/composables/useMediaQuery.ts";
import UserAvatar from "@/components/ui/UserAvatar.vue";
import VehicleAvatar from "@/components/vehicles/VehicleAvatar.vue";
import GroupManagementDropdown from "@/views/Group/components/GroupManagementDropdown.vue";
import GroupItemMenu from "@/views/Group/components/GroupItemMenu.vue";
import GroupMemberMenu from "@/views/Group/components/GroupMemberMenu.vue";
import GroupRoleBadge from "@/views/Group/components/GroupRoleBadge.vue";
import {
  useGroupItemMenus,
  vehicleOdometer,
  vehicleSpec,
  type GroupWorkspaceEmits,
  type GroupWorkspaceProps,
} from "@/views/Group/groupPage.ts";
import { getGroupMemberRoleLabel } from "@repo/validation";

const props = defineProps<GroupWorkspaceProps>();
const emit = defineEmits<GroupWorkspaceEmits>();
const router = useRouter();
const isMobile = useIsMobile();

const { vehicleMenu, inviteMenu } = useGroupItemMenus(props, {
  removeVehicle: (id) => emit("removeVehicle", id),
  cancelInvite: (id) => emit("cancelInvite", id),
});

const pane = ref<"vehicles" | "members">("vehicles");
const panes = computed(() => [
  { label: `Vehicles`, value: "vehicles" },
  { label: `Members`, value: "members" },
]);
const show = (which: "vehicles" | "members") => !isMobile.value || pane.value === which;
</script>

<template>
  <div class="flex flex-col gap-6">
    <header class="flex items-start justify-between gap-4">
      <div class="flex min-w-0 flex-col gap-1.5">
        <h1 class="text-2xl wrap-break-word lg:text-3xl">{{ group.name }}</h1>
        <p v-if="group.description" class="max-w-prose text-muted">{{ group.description }}</p>
      </div>
      <GroupManagementDropdown :details="group" />
    </header>

    <!-- Phones only: one pane at a time. -->
    <UTabs
      v-if="isMobile"
      v-model="pane"
      :items="panes"
      :content="false"
      color="neutral"
      size="md"
      class="w-full"
      :ui="{
        list: 'bg-elevated',
        indicator: 'bg-default shadow-xs ring ring-default',
        trigger: 'data-[state=active]:text-highlighted',
      }"
    />

    <div class="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <!-- ── Vehicles ─────────────────────────────────────────────── -->
      <section v-show="show('vehicles')" class="flex min-w-0 flex-col gap-3">
        <AppSectionHeader v-if="!isMobile" title="Vehicles" />

        <!-- Without permission to add, there is no tile to fill the grid, so say why it's empty. -->
        <UEmpty
          v-if="!group.vehicles.length && !canAddVehicles"
          variant="naked"
          :icon="AppIcons.carFront"
          title="No vehicles shared yet"
          description="When the owner or an admin shares a vehicle, everyone here can log refills and services for it."
        />

        <ul v-else class="grid grid-cols-2 gap-3 md:grid-cols-3 lg:gap-4">
          <li v-for="{ vehicle } in group.vehicles" :key="vehicle.id" class="group relative min-w-0">
            <RouterLink
              :to="`/vehicles/${vehicle.id}`"
              class="flex h-full flex-col overflow-hidden rounded-xl border border-default bg-default outline-none hover:border-accented hover:surface-2 focus-visible:ring-2 focus-visible:ring-primary/50"
            >
              <div class="relative aspect-video">
                <VehicleAvatar :image="vehicle.image" :type="vehicle.type.code" class="absolute inset-0 rounded-none" />
                <UBadge v-if="vehicle.licensePlate" class="absolute top-2 left-2 glass-chip" size="sm">
                  {{ vehicle.licensePlate }}
                </UBadge>
              </div>
              <div class="flex flex-1 flex-col gap-2 p-3">
                <div class="flex min-w-0 flex-col gap-0.5">
                  <span class="line-clamp-2 leading-snug font-medium text-highlighted">{{ vehicle.name }}</span>
                  <span class="truncate text-xs text-muted">{{ vehicleSpec(vehicle) || "No details" }}</span>
                </div>
                <div class="mt-auto flex items-center justify-between gap-2 text-xs text-muted">
                  <span class="flex min-w-0 items-center gap-1.5">
                    <UserAvatar
                      :name="vehicle.owner.name"
                      :image="vehicle.owner.image"
                      class="size-5"
                      class-fallback="text-[8px]"
                    />
                    <span class="truncate">{{ vehicle.owner.id === currentUserId ? "You" : vehicle.owner.name }}</span>
                  </span>
                  <span class="hidden shrink-0 mono-data font-normal text-muted sm:inline">{{
                    vehicleOdometer(vehicle)
                  }}</span>
                </div>
              </div>
            </RouterLink>
            <div class="absolute top-1.5 right-1.5">
              <GroupItemMenu :title="vehicle.name" :label="`Manage ${vehicle.name}`" :items="vehicleMenu(vehicle)" />
            </div>
          </li>

          <!-- The add action lives where the next card will appear. -->
          <li v-if="canAddVehicles">
            <button
              type="button"
              class="flex h-full min-h-40 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-accented text-muted transition-colors outline-none hover:bg-elevated/60 hover:text-highlighted focus-visible:ring-2 focus-visible:ring-primary/50"
              @click="emit('addVehicle')"
            >
              <Icon name="plus" class="size-5" />
              <span class="text-sm font-medium">Add vehicle</span>
            </button>
          </li>
        </ul>
      </section>

      <!-- ── Side panel: people and settings ──────────────────────── -->
      <aside v-show="show('members')" class="flex min-w-0 flex-col gap-4 lg:sticky lg:top-6">
        <AppCard padding="none" class="overflow-hidden">
          <div class="flex items-center justify-between gap-3 py-2 ps-4 pe-2">
            <h2 class="flex items-baseline gap-2 text-base font-semibold text-highlighted">Members</h2>
            <UButton
              v-if="canManage"
              :icon="AppIcons.userPlus"
              label="Invite"
              size="sm"
              variant="ghost"
              @click="emit('invite')"
            />
          </div>
          <ul class="border-t border-default">
            <li
              v-for="member in group.members"
              :key="member.user.id"
              class="row-divider-inset flex items-center gap-3 py-2.5 ps-4 pe-2"
            >
              <UserAvatar :name="member.user.name" :image="member.user.image" class="size-8 shrink-0" />
              <div class="flex min-w-0 flex-1 flex-col">
                <span class="truncate text-sm text-highlighted">
                  {{ member.user.name }}<span v-if="member.user.id === currentUserId" class="text-dimmed"> (you)</span>
                </span>
                <span class="text-xs text-muted">{{ getGroupMemberRoleLabel(member.role) }}</span>
              </div>
              <div class="flex w-8 shrink-0 justify-end">
                <GroupMemberMenu
                  v-if="canManage && member.role !== 'OWNER' && member.user.id !== currentUserId"
                  :member="member"
                  :viewer-role="group.userRole"
                  @change-role="(role) => emit('changeRole', member.user.id, role)"
                  @remove="emit('removeMember', member)"
                />
              </div>
            </li>
            <li
              v-for="invite in group.invites"
              :key="invite.id"
              class="row-divider-inset flex items-center gap-3 py-2.5 ps-4 pe-2"
            >
              <span
                class="grid size-8 shrink-0 place-items-center rounded-full border border-dashed border-accented text-dimmed"
              >
                <Icon name="mail" class="size-3.5" />
              </span>
              <div class="flex min-w-0 flex-1 flex-col">
                <span class="truncate text-sm text-default">{{ invite.email }}</span>
                <span class="text-xs text-dimmed"
                  >Invited as {{ getGroupMemberRoleLabel(invite.roleToGrant).toLowerCase() }}</span
                >
              </div>
              <div class="flex w-8 shrink-0 justify-end">
                <GroupItemMenu
                  v-if="canManage"
                  :title="invite.email"
                  :label="`Manage invitation for ${invite.email}`"
                  :items="inviteMenu(invite)"
                />
              </div>
            </li>
          </ul>
        </AppCard>

        <AppCard padding="none" class="overflow-hidden">
          <h2 class="py-3 ps-4 text-base font-semibold text-highlighted">About this group</h2>
          <dl class="divide-y divide-default border-t border-default text-sm">
            <div class="flex items-center justify-between gap-3 px-4 py-2.5">
              <dt class="text-muted">Your role</dt>
              <dd><GroupRoleBadge :role="group.userRole" /></dd>
            </div>
            <div class="flex items-center justify-between gap-3 px-4 py-2.5">
              <dt class="text-muted">Who can add vehicles</dt>
              <dd class="text-default">{{ group.rules.membersCanAddVehicles ? "Everyone" : "Owner and admins" }}</dd>
            </div>
            <div class="flex items-center justify-between gap-3 px-4 py-2.5">
              <dt class="text-muted">Created</dt>
              <dd class="text-default">{{ formatDate(group.createdAt) }}</dd>
            </div>
          </dl>
          <div v-if="canManage" class="border-t border-default p-2">
            <UButton
              :icon="AppIcons.edit"
              label="Edit group"
              variant="ghost"
              block
              class="justify-start"
              @click="router.push({ name: 'GroupEdit', params: { id: group.id } })"
            />
          </div>
        </AppCard>
      </aside>
    </div>
  </div>
</template>
