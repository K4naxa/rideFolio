<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";
import type { MaintenancePartInput, TAccessibleVehicle } from "@repo/validation";
import { computed } from "vue";

import MobilePartSelection from "@/modals/Maintenance/components/MobilePartSelection.vue";
import { useMaintenancePartCategories } from "@/lib/queries/maintenances/maintenance-queries";

import MaintenancePartFormItem from "@/modals/Maintenance/components/MaintenancePartFormItem.vue";

import AnimatedSize from "@/components/ui/AnimatedSize.vue";
import { Badge } from "@/components/ui/badge";
import { useMaintenanceParts } from "@/modals/Maintenance/composables/useMaintenanceParts.ts";
import { AppIcons } from "@/assets/AppIcons.ts";

const props = defineProps<{ selectedVehicle: TAccessibleVehicle | undefined }>();
const formParts = defineModel<MaintenancePartInput[]>("parts", {
  required: true,
});

const { data: partCategories, isLoading: partCategoriesLoading } = useMaintenancePartCategories(
  computed(() => props.selectedVehicle?.vehicleData.type.code),
);

const { add, remove, toggleLocation, setLabel } = useMaintenanceParts(formParts);
</script>

<template>
  <UDrawer
    title="Serviced Parts"
    :disabled="!selectedVehicle"
    class="w-full"
    description="Add parts that were serviced during this maintenance."
    handleOnly
  >
    <UButton
      class="flex w-full justify-between"
      variant="subtle"
      color="neutral"
      size="lg"
      :disabled="!selectedVehicle"
    >
      <span v-if="!formParts.length" class="flex items-center gap-2">
        <Icon name="maintenance" /> Add Parts
      </span>
      <span v-else class="flex items-center gap-2">
        <Icon name="maintenance" /> Parts <Badge variant="secondary">{{ formParts.length }}</Badge>
      </span>
      <Icon name="arrowRight" class="h-4 w-4" />
    </UButton>

    <template #body>
      <div class="gaps-sm flex min-h-96 flex-1 flex-col overflow-y-auto">
        <AnimatedSize class="">
          <Transition name="fade">
            <UEmpty
              title="No parts added yet"
              description="Add parts to see them listed here"
              v-if="!formParts.length"
              :icon="AppIcons.maintenance"
              variant="naked"
              class="[&_svg]:text-brand [&_svg]:size-5"
            />
          </Transition>

          <TransitionGroup name="list" tag="div" class="flex flex-col gap-3">
            <MaintenancePartFormItem
              v-for="part in formParts"
              :key="part.groupId"
              :part="part"
              :partCategories="partCategories"
              @label-change="setLabel"
              @location-toggle="toggleLocation"
              @remove="remove"
            />
          </TransitionGroup>
        </AnimatedSize>
      </div>
    </template>
    <!-- parts list -->

    <template #footer>
      <MobilePartSelection
        @addPart="add"
        :partCategories="partCategories ?? []"
        :isLoading="partCategoriesLoading"
      />
    </template>
  </UDrawer>
</template>
