<script setup lang="ts">
import type {
  MaintenanceCategoryPart,
  MaintenanceCategoryWithParts,
  MaintenancePartInput,
  TAccessibleVehicle,
} from "@repo/validation";
import { computed, ref, watch } from "vue";

import MobilePartSelection from "@/modals/Maintenance/components/MobilePartSelection.vue";
import { useMaintenancePartCategories } from "@/lib/queries/maintenances/maintenance-queries";
import { usePartCleaner } from "@/modals/Maintenance/composables/usePartCleaner";
import { Empty } from "@/components/ui/empty";
import EmptyTitle from "@/components/ui/empty/EmptyTitle.vue";
import EmptyDescription from "@/components/ui/empty/EmptyDescription.vue";
import { timestamp } from "@vueuse/core";
import MaintenancePartFormItem from "@/modals/Maintenance/components/MaintenancePartFormItem.vue";
import { AppIcons } from "@/assets/AppIcons.ts";
import { useMaintenanceParts } from "@/modals/Maintenance/composables/useMaintenanceParts.ts";
import { useToast } from "@nuxt/ui/composables";

const toast = useToast();
const formParts = defineModel<MaintenancePartInput[]>("parts", {
  required: true,
  default: () => [],
});
const props = defineProps<{
  selectedVehicle: TAccessibleVehicle | undefined;
}>();

const { data: partCategories, isLoading: partCategoriesLoading } = useMaintenancePartCategories(
  computed(() => props.selectedVehicle?.vehicleData.type.code),
);
const { cleanupPartsForVehicleType } = usePartCleaner();

const selectedCategory = ref<MaintenanceCategoryWithParts | undefined>(undefined);
const selectedPart = ref<MaintenanceCategoryPart | undefined>(undefined);

const { add, remove, toggleLocation, setLabel } = useMaintenanceParts(formParts);

const customPartName = ref("");

function createPart() {
  if (!selectedPart.value || !selectedCategory.value) return;

  const newPart: MaintenancePartInput = {
    groupId: timestamp().toString(),
    categoryCode: selectedCategory.value.code,
    categoryName: selectedCategory.value.name,
    partId: selectedPart.value.id,
    partCode: selectedPart.value.code,
    partName: selectedPart.value.name,
    customName: customPartName.value,
    label: "",
    description: "",
    locations: [],
  };

  selectedPart.value = undefined;
  add(newPart);
}
watch(
  () => partCategories.value,
  (newCategories, oldCategories) => {
    // skip on the initial load
    if (!newCategories || oldCategories?.length === 0) return;

    const oldParts = formParts.value || [];

    const oldPartsCount = oldParts.length || 0;
    const cleanedParts = cleanupPartsForVehicleType(oldParts, newCategories);
    const newPartsCount = cleanedParts.length;

    formParts.value = cleanedParts;

    if (oldPartsCount !== newPartsCount) {
      const removedPartsCount = oldPartsCount - newPartsCount;
      toast.add({
        title: `${removedPartsCount} parts were removed.`,
        description: "These parts are not compatible with the selected vehicle type.",
        icon: AppIcons.alert,
      });
    }
  },
);

watch(
  () => selectedCategory.value,
  () => {
    selectedPart.value = undefined;
  },
);
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden">
    <!-- part Creation -->

    <div>
      <section class="shrink-0">
        <div class="flex flex-col gap-4 lg:flex-row">
          <div class="flex-1">
            <USelectMenu
              v-model="selectedCategory"
              label-key="name"
              :loading="partCategoriesLoading"
              :items="partCategories"
              class="w-full"
              size="xl"
              :ui="{ content: 'min-w-fit' }"
              placeholder="Select Category"
            />
          </div>

          <div class="flex-1">
            <USelectMenu
              v-model="selectedPart"
              label-key="name"
              :loading="partCategoriesLoading"
              :disabled="!selectedCategory"
              :items="selectedCategory ? selectedCategory.parts : []"
              class="w-full"
              size="xl"
              :ui="{ content: 'min-w-fit' }"
              placeholder="Select Part"
            />
          </div>

          <UButton type="button" size="lg" @click="createPart" :disabled="!selectedPart"
            >Add</UButton
          >
        </div>
      </section>
      <section class="mt-2 lg:hidden">
        <div>
          <MobilePartSelection
            :disabled="!selectedVehicle"
            :part-categories="partCategories"
            :is-loading="partCategoriesLoading"
          />
        </div>
      </section>
    </div>

    <!-- parts list -->

    <div class="scrollbar-thin relative h-full flex-1 gap-2 overflow-y-auto rounded border p-3">
      <Transition name="fade">
        <Empty v-if="formParts.length === 0">
          <EmptyTitle>No parts added yet</EmptyTitle>
          <EmptyDescription
            >Add parts using the controls above to track serviced parts.</EmptyDescription
          >
        </Empty>
      </Transition>
      <TransitionGroup name="list" tag="div" class="relative flex max-h-0 min-h-0 flex-col gap-2">
        <MaintenancePartFormItem
          v-for="part in formParts"
          :part="part"
          :partCategories="partCategories"
          @label-change="setLabel"
          @location-toggle="toggleLocation"
          @remove="remove"
          :key="part.groupId"
        />
      </TransitionGroup>
    </div>
  </div>
</template>
