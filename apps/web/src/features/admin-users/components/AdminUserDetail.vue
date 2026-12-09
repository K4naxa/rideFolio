<script setup lang="ts">
/**
 * One user's admin view, shared by the desktop rail and the phone page, which
 * only supply the chrome around it.
 *
 * Laid out like a phone's account settings: a centred identity header, then
 * inset groups of 44px label/value rows (Account, Activity, Vehicles, Plan) so
 * it reads as native on a phone and stays scannable in the rail. Counts, dates
 * and vehicle identity only; the footnote says so.
 *
 * Each row's icon sits inside its <dt>, and a meter is a second <dd>, so the
 * rows stay valid description-list groups.
 */
import { computed } from "vue";
import { format, formatDistanceToNowStrict } from "date-fns";
import {
  formatBytes,
  getOdometerUnit,
  type AdminUserBenefit,
  type AdminUserDetail,
  type AdminUserVehicle,
} from "@repo/validation";
import { AppIcons } from "@/assets/AppIcons.ts";
import UserAvatar from "@/components/ui/UserAvatar.vue";
import VehicleAvatar from "@/components/vehicles/VehicleAvatar.vue";
import AdminUserActivityBars from "./AdminUserActivityBars.vue";

const props = defineProps<{ user: AdminUserDetail }>();

const logs12w = computed(() => props.user.weeklyLogs.reduce((a, b) => a + b, 0));
const logs7d = computed(() => props.user.weeklyLogs[props.user.weeklyLogs.length - 1] ?? 0);

const totals = computed(() => [
  { label: "Refills", value: props.user.totals.refills, icon: AppIcons.refill, tone: "text-refill" },
  { label: "Services", value: props.user.totals.services, icon: AppIcons.service, tone: "text-service" },
  { label: "Notes", value: props.user.totals.notes, icon: AppIcons.notes, tone: "text-note" },
  { label: "To-dos", value: props.user.totals.todos, icon: AppIcons.todo, tone: "text-todo" },
]);

// -1 means unlimited (admins). A plan with no storage reads as "not on this plan", not "0 B of 0 B".
const limits = computed(() => {
  const e = props.user.entitlements;
  const vehiclesUnlimited = e.maxVehicles === -1;
  const storageUnlimited = e.maxFileStorageBytes === -1;
  return {
    maxVehicles: vehiclesUnlimited ? "unlimited" : e.maxVehicles,
    vehiclesPct: vehiclesUnlimited || !e.maxVehicles ? null : (e.usedVehicles / e.maxVehicles) * 100,
    vehiclesOver: !vehiclesUnlimited && e.usedVehicles > e.maxVehicles,
    storageIncluded: storageUnlimited || e.maxFileStorageBytes > 0,
    maxStorage: storageUnlimited ? "unlimited" : formatBytes(e.maxFileStorageBytes),
    storagePct:
      storageUnlimited || !e.maxFileStorageBytes ? null : (e.usedFileStorageBytes / e.maxFileStorageBytes) * 100,
  };
});

// Same plan colours as the list: Free neutral, Starter green, Pro amber. Light mode
// uses the 700 shade: the default 500 fails AA on white.
const planText = computed(() =>
  props.user.plan.code === "STARTER"
    ? "text-success-700 dark:text-success"
    : props.user.plan.code === "PRO"
      ? "text-primary-700 dark:text-primary"
      : "text-highlighted",
);

// Year, make and model (unless the name already says it) and the odometer reading.
function vehicleSubtitle(v: AdminUserVehicle) {
  const makeModel = [v.make, v.model].filter(Boolean).join(" ");
  const odometer =
    v.odometer == null ? null : `${Math.round(v.odometer).toLocaleString()} ${getOdometerUnit(v.odometerType)}`;
  return [v.year, v.name.includes(makeModel) ? null : makeModel, odometer].filter(Boolean).join(" · ") || "—";
}

// "+1 vehicle · +1 GB storage"
function benefitSummary(b: AdminUserBenefit) {
  const { extraVehicles, extraFileStorageBytes } = b.grantedValues;
  return (
    [
      extraVehicles && `+${extraVehicles} ${extraVehicles === 1 ? "vehicle" : "vehicles"}`,
      extraFileStorageBytes && `+${formatBytes(extraFileStorageBytes)} storage`,
    ]
      .filter(Boolean)
      .join(" · ") || "—"
  );
}

const ago = (date: Date | null) => (date ? formatDistanceToNowStrict(date, { addSuffix: true }) : "Never");

const row = "row-divider-inset flex min-h-11 flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5";
const label = "flex min-w-0 flex-1 items-center gap-3 text-sm text-default";
const tile = "grid size-7 shrink-0 place-items-center rounded-md bg-elevated text-muted";
</script>

<template>
  <div class="flex flex-col gap-7">
    <header class="flex flex-col items-center gap-3 pt-2 text-center">
      <UserAvatar :name="user.name" :image="user.image" class="size-20 rounded-2xl" class-fallback="text-xl" />
      <div class="flex max-w-full min-w-0 flex-col items-center gap-0.5">
        <h2 class="text-xl leading-snug font-semibold tracking-tight wrap-break-word text-highlighted">
          {{ user.name }}
        </h2>
        <span class="max-w-full truncate text-sm text-muted select-all">{{ user.email }}</span>
      </div>
      <div class="flex flex-wrap justify-center gap-1.5">
        <UBadge variant="soft" color="neutral" :class="['rounded-full', planText]">{{ user.plan.name }} plan</UBadge>
        <UBadge v-if="user.role === 'admin'" variant="outline" color="neutral" class="rounded-full">Admin</UBadge>
        <UBadge v-if="user.banned" color="error" variant="soft" class="rounded-full text-error-700 dark:text-error">
          Banned
        </UBadge>
      </div>
    </header>

    <UAlert
      v-if="user.banned"
      color="error"
      variant="subtle"
      :icon="AppIcons.userLock"
      :title="
        user.banExpires
          ? `Sign-in blocked until ${format(user.banExpires, 'd MMM yyyy')}`
          : 'Sign-in blocked permanently'
      "
      :description="user.banReason ? `Reason: ${user.banReason}` : undefined"
    />

    <section aria-labelledby="admin-user-account" class="flex flex-col gap-2">
      <AppSectionHeader variant="caption" id="admin-user-account" class="px-4 mono-label">Account</AppSectionHeader>
      <dl class="overflow-hidden rounded-xl border border-default surface-2">
        <div :class="row">
          <dt :class="label">
            <span :class="tile"><component :is="AppIcons.calendar" class="size-4" aria-hidden="true" /></span>
            Joined
          </dt>
          <dd class="text-sm text-highlighted">{{ format(user.createdAt, "d MMM yyyy") }}</dd>
        </div>
        <div :class="row">
          <dt :class="label">
            <span :class="tile"><component :is="AppIcons.clock" class="size-4" aria-hidden="true" /></span>
            Last active
          </dt>
          <dd :class="['text-sm', user.lastActiveAt ? 'text-highlighted' : 'text-dimmed']">
            {{ ago(user.lastActiveAt) }}
          </dd>
        </div>
        <div :class="row">
          <dt :class="label">
            <span :class="tile"><component :is="AppIcons.mail" class="size-4" aria-hidden="true" /></span>
            Email
          </dt>
          <dd v-if="user.emailVerified" class="flex items-center gap-1.5 text-sm text-highlighted">
            <component :is="AppIcons.circleCheck" class="size-4 text-success" aria-hidden="true" />
            Verified
          </dd>
          <dd v-else class="flex items-center gap-1.5 text-sm text-warning-700 dark:text-warning">
            <component :is="AppIcons.alert" class="size-4" aria-hidden="true" />
            Not verified
          </dd>
        </div>
        <div :class="row">
          <dt :class="label">
            <span :class="tile"><component :is="AppIcons.users" class="size-4" aria-hidden="true" /></span>
            Groups
          </dt>
          <dd class="mono-data text-sm">{{ user.groupCount }}</dd>
        </div>
      </dl>
    </section>

    <section aria-labelledby="admin-user-activity" class="flex flex-col gap-2">
      <h3 id="admin-user-activity" class="px-4 mono-label">Activity</h3>
      <div class="overflow-hidden rounded-xl border border-default surface-2">
        <div class="flex flex-col gap-3 px-4 pt-3.5 pb-3">
          <div class="flex items-baseline justify-between gap-3">
            <span class="text-sm text-default">
              <span class="mono-data text-base">{{ logs12w }}</span> logs in 12 weeks
            </span>
            <span class="text-xs text-muted"
              ><span class="mono-data">{{ logs7d }}</span> this week</span
            >
          </div>
          <AdminUserActivityBars :weeks="user.weeklyLogs" />
        </div>
        <dl class="row-divider">
          <div v-for="t in totals" :key="t.label" :class="row">
            <dt :class="label">
              <span :class="tile"><component :is="t.icon" :class="['size-4', t.tone]" aria-hidden="true" /></span>
              {{ t.label }}
            </dt>
            <dd class="mono-data text-sm">{{ t.value }}</dd>
          </div>
        </dl>
      </div>
    </section>

    <section aria-labelledby="admin-user-vehicles" class="flex flex-col gap-2">
      <h3 id="admin-user-vehicles" class="px-4 mono-label">Vehicles · {{ user.vehicles.length }}</h3>
      <ul v-if="user.vehicles.length" class="overflow-hidden rounded-xl border border-default surface-2">
        <li
          v-for="vehicle in user.vehicles"
          :key="vehicle.id"
          class="row-divider-inset flex min-h-15 items-center gap-3 px-4 py-2.5"
        >
          <VehicleAvatar :type="vehicle.type" class="size-9 shrink-0 rounded-lg" />
          <div class="flex min-w-0 flex-1 flex-col gap-0.5">
            <span class="flex min-w-0 items-center gap-1.5 text-sm font-medium text-highlighted">
              <span class="truncate">{{ vehicle.name }}</span>
              <UTooltip v-if="vehicle.shared" text="Shared in a group">
                <component :is="AppIcons.users" class="size-3.5 shrink-0 text-muted" aria-label="Shared" />
              </UTooltip>
            </span>
            <span class="truncate text-xs text-muted">{{ vehicleSubtitle(vehicle) }}</span>
          </div>
          <div class="flex shrink-0 flex-col items-end gap-0.5 text-xs text-muted">
            <span
              ><span class="mono-data">{{ vehicle.refills }}</span> refills</span
            >
            <span
              ><span class="mono-data">{{ vehicle.services }}</span> services</span
            >
          </div>
        </li>
      </ul>
      <p v-else class="rounded-xl border border-dashed border-default px-4 py-5 text-center text-sm text-muted">
        No vehicles added yet.
      </p>
    </section>

    <section aria-labelledby="admin-user-plan" class="flex flex-col gap-2">
      <h3 id="admin-user-plan" class="px-4 mono-label">Plan and limits</h3>
      <dl class="overflow-hidden rounded-xl border border-default surface-2">
        <div :class="row">
          <dt :class="label">
            <span :class="tile"><component :is="AppIcons.subscription" class="size-4" aria-hidden="true" /></span>
            Plan
          </dt>
          <dd :class="['text-sm font-medium', planText]">{{ user.plan.name }}</dd>
        </div>
        <div :class="row">
          <dt :class="label">
            <span :class="tile"><component :is="AppIcons.car" class="size-4" aria-hidden="true" /></span>
            Vehicles
          </dt>
          <dd
            :class="[
              'flex items-center gap-1.5 text-sm',
              limits.vehiclesOver ? 'text-warning-700 dark:text-warning' : 'text-highlighted',
            ]"
          >
            <component :is="AppIcons.alert" v-if="limits.vehiclesOver" class="size-4" aria-hidden="true" />
            <span class="font-mono font-medium tabular-nums">{{ user.entitlements.usedVehicles }}</span>
            <span class="text-muted">of {{ limits.maxVehicles }}</span>
          </dd>
          <dd v-if="limits.vehiclesPct !== null" class="basis-full pl-10">
            <UProgress
              :model-value="Math.min(100, limits.vehiclesPct)"
              size="xs"
              :color="limits.vehiclesOver ? 'warning' : 'primary'"
              :aria-label="`${user.entitlements.usedVehicles} of ${limits.maxVehicles} vehicles used`"
            />
          </dd>
        </div>
        <div :class="row">
          <dt :class="label">
            <span :class="tile"><component :is="AppIcons.database" class="size-4" aria-hidden="true" /></span>
            Storage
          </dt>
          <dd v-if="limits.storageIncluded" class="text-sm text-highlighted">
            <span class="mono-data">{{ formatBytes(user.entitlements.usedFileStorageBytes) }}</span>
            <span class="text-muted"> of {{ limits.maxStorage }}</span>
          </dd>
          <dd v-else class="text-sm text-dimmed">Not on this plan</dd>
          <dd v-if="limits.storagePct !== null" class="basis-full pl-10">
            <UProgress
              :model-value="Math.min(100, limits.storagePct)"
              size="xs"
              :color="limits.storagePct >= 85 ? 'warning' : 'primary'"
              :aria-label="`Storage ${Math.round(limits.storagePct)}% used`"
            />
          </dd>
        </div>
      </dl>
    </section>

    <section aria-labelledby="admin-user-benefits" class="flex flex-col gap-2">
      <h3 id="admin-user-benefits" class="px-4 mono-label">Active benefits · {{ user.benefits.length }}</h3>
      <ul v-if="user.benefits.length" class="overflow-hidden rounded-xl border border-default surface-2">
        <li
          v-for="benefit in user.benefits"
          :key="benefit.id"
          class="row-divider-inset flex min-h-15 items-center gap-3 px-4 py-2.5"
        >
          <span :class="tile"><component :is="AppIcons.gift" class="size-4" aria-hidden="true" /></span>
          <div class="flex min-w-0 flex-1 flex-col gap-0.5">
            <span class="truncate text-sm font-medium text-highlighted">{{ benefit.name }}</span>
            <span class="truncate text-xs text-muted">{{ benefitSummary(benefit) }}</span>
          </div>
          <div v-if="benefit.expiresAt" class="flex shrink-0 flex-col items-end gap-0.5 text-xs">
            <span class="text-highlighted">Ends {{ format(benefit.expiresAt, "d MMM yyyy") }}</span>
            <span class="text-muted">{{ formatDistanceToNowStrict(benefit.expiresAt, { addSuffix: true }) }}</span>
          </div>
          <span v-else class="shrink-0 text-xs text-muted">Permanent</span>
        </li>
      </ul>
      <p v-else class="rounded-xl border border-dashed border-default px-4 py-5 text-center text-sm text-muted">
        No active benefits.
      </p>
      <p class="px-4 text-xs text-dimmed">Counts and dates only. Costs, note text and files stay private.</p>
    </section>
  </div>
</template>
