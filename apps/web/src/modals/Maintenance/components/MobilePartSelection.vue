<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";
import { Button } from "@/components/ui/button";
import {
  type MaintenanceCategoryPart,
  type MaintenanceCategoryWithParts,
  type MaintenancePartInput,
  type PartLocation,
} from "@repo/validation";
import { timestamp } from "@vueuse/core";
import { ref } from "vue";
import AnimatedSize from "@/components/ui/AnimatedSize.vue";

const props = defineProps<{
  partCategories: MaintenanceCategoryWithParts[] | undefined;
  isLoading: boolean;
}>();

const emit = defineEmits<{
  (e: "addPart", part: MaintenancePartInput): void;
}>();

const initialPartValues: MaintenancePartInput = {
  groupId: timestamp().toString(),
  partId: "",
  partCode: "",
  partName: "",
  categoryCode: "",
  categoryName: "",
  customName: "",
  locations: [],
};
const newPartState = ref<MaintenancePartInput>(initialPartValues);

function resetNewPart() {
  newPartState.value = initialPartValues;
}

const selectedCategory = ref<MaintenanceCategoryWithParts | undefined>(undefined);
const selectedPart = ref<MaintenanceCategoryPart | undefined>(undefined);
const isDrawerOpen = ref(false);

function selectCategory(category: MaintenanceCategoryWithParts | undefined) {
  selectedCategory.value = category;
  selectedPart.value = undefined;
  newPartState.value = {
    ...newPartState.value,
    categoryCode: category ? category.code : "",
    categoryName: category ? category.name : "",
  };
}
function selectPart(part: MaintenanceCategoryPart | undefined) {
  selectedPart.value = part;
  newPartState.value = {
    ...newPartState.value,
    groupId: timestamp().toString(),
    partId: part ? part.id : "",
    partCode: part ? part.code : "",
    partName: part ? part.name : "",
    customName: "",
    label: "",
    locations: [],
  };
}

function handleLocationToggle(location: PartLocation) {
  if (!newPartState.value) return;

  const exists = newPartState.value.locations.find((loc) => loc.id === location.id);
  if (exists) {
    newPartState.value.locations = newPartState.value.locations.filter((loc) => loc.id !== location.id);
  } else {
    newPartState.value.locations.push(location);
  }
}

function addPart() {
  console.log("newPartState.value", newPartState.value);

  emit("addPart", newPartState.value);
  isDrawerOpen.value = false;

  setTimeout(() => {
    resetNewPart();
    selectedCategory.value = undefined;
    selectedPart.value = undefined;
  }, 200);
}

const locIsSelected = (loc: PartLocation) => newPartState.value.locations.some((l) => l.id === loc.id);
</script>

<template>
  <UDrawer
    v-model:open="isDrawerOpen"
    title="Add a new part"
    description="Provide the part information"
    class="w-full"
    handleOnly
  >
    <UButton type="button" class="w-full justify-center" label="Add part" size="lg" />

    <template #body>
      <AnimatedSize>
        <div class="flex flex-col gap-4">
          <UFormField label="Category">
            <ResponsiveSelect
              :items="props.partCategories || []"
              v-model="selectedCategory"
              title="Select a category"
              description="What category does this part belong to?"
              label-key="name"
              placeholder="Select Category"
              @select="selectCategory"
            />
          </UFormField>

          <UFormField label="Part">
            <ResponsiveSelect
              title="Select a part"
              :items="selectedCategory?.parts ?? []"
              v-model="selectedPart"
              label-key="name"
              placeholder="Select Part"
              @select="selectPart"
            />
          </UFormField>

          <UFormField v-if="selectedPart?.validLocations && selectedPart?.validLocations.length > 0" label="Locations">
            <ul class="flex justify-around gap-2">
              <UButton
                color="neutral"
                variant="subtle"
                activeColor="primary"
                :active="locIsSelected(location)"
                size="xl"
                v-for="location in selectedPart.validLocations"
                :key="location.id"
                class="flex-1 justify-center"
                @click="handleLocationToggle(location)"
              >
                <span class="text-xs">
                  {{
                    location.name
                      .split(" ")
                      .map((word: string) => word[0]?.toUpperCase() || "")
                      .join("")
                  }}
                </span>
              </UButton>
            </ul>
          </UFormField>

          <!-- Custom Details -->
          <UFormField label="Custom Details">
            <UInput
              class="w-full"
              type="text"
              placeholder="Add label or details here.."
              v-model="newPartState.label"
              @submit="addPart"
            />
          </UFormField>

          <Button type="button" @click="addPart" variant="default" class="mt-4 h-fit w-full">
            <Icon name="check" /> Add {{ selectedPart?.code }}
          </Button>
        </div>
      </AnimatedSize>
    </template>
  </UDrawer>
</template>
