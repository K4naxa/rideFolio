<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";
import { useModalStore } from "@/stores/modal.ts";
import { useUserPreferences } from "@/lib/composables/useUserPreferences";
import { useMaintenance } from "@/lib/queries/maintenances/maintenance-queries.ts";
import { computed } from "vue";
import { getInitials } from "@/lib/utils.ts";
import { AppIcons } from "@/assets/AppIcons.ts";
import ResponsiveModal from "@/components/ResponsiveModal.vue";

const modalStore = useModalStore();

const isOpen = computed(() => modalStore.isOpen && modalStore.type === "maintenanceDetails");
const maintenanceId = computed(() => (isOpen.value ? modalStore.itemId : undefined));

function handleOpenChange(value: boolean | undefined) {
  if (!value && modalStore.type === "maintenanceDetails") modalStore.onClose();
}

const { data: maintenance, isLoading } = useMaintenance(maintenanceId);

const { currencySymbol } = useUserPreferences();

// function handleEdit() {
//   if (!maintenance.value) return;
//   modalStore.onOpen("createMaintenance", maintenance.value.id);
// }
</script>

<template>
  <ResponsiveModal
    :open="isOpen"
    @update:open="handleOpenChange"
    title="Maintenance"
    icon="maintenance"
    icon-type="maintenance"
    content-class="max-w-xl"
    :date="maintenance?.date"
    :vehicleId="maintenance?.vehicleId"
  >
    <!--    <template #actions>-->
    <!--      <UButton variant="ghost" color="neutral" @click="handleEdit" :icon="AppIcons.edit" class="text-muted" />-->
    <!--    </template>-->

    <template #body>
      <!-- Loading -->
      <div v-if="isLoading" class="flex flex-col items-center justify-center gap-3 py-12">
        <div
          class="border-primary h-6 w-6 animate-spin rounded-full border-2 border-t-transparent"
        />
        <span class="text-muted-foreground text-sm">Loading details...</span>
      </div>

      <template v-else-if="maintenance">
        <!-- Title + provider -->
        <div class="flex flex-col gap-1.5">
          <h2 class="text-foreground text-lg font-medium">{{ maintenance.title }}</h2>
          <div
            v-if="maintenance.serviceProvider"
            class="text-toned inline-flex items-center gap-1.5 text-sm"
          >
            <Icon name="location" size="sm" class="text-muted" />
            <span>{{ maintenance.serviceProvider }}</span>
          </div>
        </div>

        <!-- Metric tiles -->
        <div class="flex flex-wrap gap-2">
          <div
            class="border-border flex min-w-fit flex-1 shrink-0 flex-col gap-1 rounded-md border px-3 py-2.5"
          >
            <span
              class="text-muted-foreground inline-flex items-center gap-1 text-xs font-medium tracking-wide uppercase"
            >
              <Icon name="odoDistance" size="sm" />
              Odometer
            </span>
            <span
              class="text-foreground inline-flex items-baseline gap-1 text-base font-medium tracking-tight"
            >
              {{ maintenance.odometerData.value?.toLocaleString() ?? "N/A" }}
              <span class="text-muted-foreground text-xs font-medium">{{
                maintenance.odometerData.unit
              }}</span>
            </span>
          </div>

          <div
            v-if="maintenance.costTotal != null"
            class="border-border bg-card flex min-w-fit flex-1 shrink-0 flex-col gap-1 rounded-md border px-3 py-2.5"
          >
            <span
              class="text-muted-foreground inline-flex items-center gap-1 text-xs font-medium tracking-wide uppercase"
            >
              <Icon name="billing" size="sm" />
              Total cost
            </span>
            <span
              class="text-foreground inline-flex items-baseline gap-1 text-base font-medium tracking-tight"
            >
              {{ maintenance.costTotal.toFixed(2) }} {{ currencySymbol }}
            </span>
          </div>
        </div>

        <!-- Parts -->
        <section v-if="maintenance.parts.length > 0" class="flex flex-col gap-2">
          <SectionHeader>Parts</SectionHeader>
          <ul class="border-border divide-border/70 flex flex-col divide-y rounded-md border">
            <li
              v-for="part in maintenance.parts"
              :key="part.groupId"
              class="flex items-center justify-between gap-3 px-3 py-2.5"
            >
              <div class="flex min-w-0 flex-col gap-0.5">
                <span class="text-foreground truncate text-sm font-medium">
                  {{ part.customName ?? part.name ?? "Unknown part" }}
                </span>
                <span v-if="part.label" class="text-muted-foreground text-sm">{{
                  part.label
                }}</span>
              </div>

              <div v-if="part.locations.length" class="ml-auto flex flex-wrap justify-end gap-1">
                <UBadge
                  v-for="loc in part.locations"
                  :key="loc.id"
                  variant="soft"
                  :label="getInitials(loc.name)"
                />
              </div>
              <UBadge
                :label="part.category.name"
                variant="soft"
                size="lg"
                class="shrink-0"
                color="neutral"
              />
            </li>
          </ul>
        </section>

        <!-- Notes -->
        <section v-if="maintenance.notes" class="flex flex-col gap-2">
          <SectionHeader>Notes</SectionHeader>
          <p
            class="bg-muted text-elevated rounded-md px-3 py-2.5 text-sm leading-relaxed whitespace-pre-line"
          >
            {{ maintenance.notes }}
          </p>
        </section>

        <!-- Logged by -->
        <div v-if="maintenance" class="text-muted inline-flex items-center gap-2 text-sm">
          <UAvatar
            :icon="AppIcons.user"
            :src="maintenance.creator?.image?.thumbnail.url"
            size="sm"
          />
          <span>
            Logged by
            <strong class="text-toned font-medium">{{ maintenance.creator?.name }}</strong>
          </span>
        </div>
      </template>
    </template>
  </ResponsiveModal>
</template>
