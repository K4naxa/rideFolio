<script setup lang="ts">
import Icon from "@/components/icons/Icon.vue";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTabContent,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import type { DrawerTab } from "@/components/ui/drawer";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  type MaintenanceCategoryPart,
  type MaintenanceCategoryWithParts,
  type MaintenancePartInput,
  type PartLocation,
} from "@repo/validation";
import { timestamp } from "@vueuse/core";
import { computed, ref } from "vue";
import { cn } from "@/lib/utils.ts";

const props = defineProps<{
  partCategories: MaintenanceCategoryWithParts[] | undefined;
  isLoading: boolean;
}>();

const emit = defineEmits<{
  (e: "addPart", part: MaintenancePartInput): void;
}>();

const newPart = ref<MaintenancePartInput>({
  groupId: "",
  partId: "",
  partCode: "",
  partNameKey: "",
  categoryCode: "",
  categoryNameKey: "",
  customName: "",
  locations: [],
});

function resetNewPart() {
  newPart.value = {
    groupId: "",
    partId: "",
    partCode: "",
    partNameKey: "",
    categoryCode: "",
    categoryNameKey: "",
    customName: "",
    label: "",
    locations: [],
  };
}

const selectedCategory = ref<MaintenanceCategoryWithParts | null>(null);
const selectedPart = ref<MaintenanceCategoryPart | null>(null);
const isDrawerOpen = ref(false);

const tabs: DrawerTab[] = [{ id: "category" }, { id: "part" }, { id: "details" }];

const activeTab = computed(() => {
  if (!selectedCategory.value) return "category";
  if (!selectedPart.value) return "part";
  return "details";
});

function selectCategory(category: MaintenanceCategoryWithParts | null) {
  selectedCategory.value = category;
  newPart.value = {
    ...newPart.value,
    categoryCode: category ? category.code : "",
    categoryNameKey: category ? category.nameKey : "",
  };
}
function selectPart(part: MaintenanceCategoryPart | null) {
  selectedPart.value = part;
  newPart.value = {
    ...newPart.value,
    groupId: timestamp().toString(),
    partId: part ? part.id : "",
    partCode: part ? part.code : "",
    partNameKey: part ? part.nameKey : "",
    customName: "",
    label: "",
    locations: [],
  };
}

function openDrawer() {
  isDrawerOpen.value = true;
}

function handleLocationToggle(location: PartLocation) {
  if (!newPart.value) return;

  const exists = newPart.value.locations.find((loc) => loc.id === location.id);
  if (exists) {
    newPart.value.locations = newPart.value.locations.filter((loc) => loc.id !== location.id);
  } else {
    newPart.value.locations.push(location);
  }
}

function addPart() {
  if (!newPart.value.partId) return;

  emit("addPart", newPart.value);
  isDrawerOpen.value = false;

  setTimeout(() => {
    resetNewPart();
    selectedCategory.value = null;
    selectedPart.value = null;
  }, 200);
}

function handleCancel() {
  // Wait for animation to finish before resetting
  setTimeout(() => {
    resetNewPart();
    selectedCategory.value = null;
    selectedPart.value = null;
  }, 200);
}
</script>

<template>
  <Drawer v-model:open="isDrawerOpen">
    <DrawerTrigger as-child>
      <Button type="button" @click="openDrawer" class="w-full"> Add part </Button>
    </DrawerTrigger>

    <DrawerContent>
      <DrawerHeader>
        <DrawerTitle>
          <span v-if="!selectedCategory"> Select Category </span>
          <span v-else-if="!selectedPart"> Select Part </span>
          <span v-else> Part Details </span>
        </DrawerTitle>
        <DrawerDescription>
          <span v-if="!selectedCategory"> Choose a part category </span>
          <span v-else-if="!selectedPart"> Select a part from {{ selectedCategory.code }} </span>
          <span v-else> Set location and custom details </span>
        </DrawerDescription>
        <Separator class="mt-1" />
      </DrawerHeader>

      <DrawerTabContent :active-tab="activeTab" :tabs="tabs">
        <!-- Step 1: Select Category -->
        <template #category>
          <section class="px-4">
            <div class="mb-2">
              <span class="text-muted-foreground text-sm"> Select a category to see available parts </span>
            </div>

            <div class="mb-4 grid grid-cols-2 gap-2.5">
              <Button
                variant="outline"
                type="button"
                class="flex h-fit flex-col items-start gap-1 p-4"
                v-for="category in props.partCategories"
                :key="category.id"
                @click="selectCategory(category)"
              >
                <Label>{{ category.code }}</Label>
                <span class="text-muted-foreground text-sm">{{ category.parts.length }} parts</span>
              </Button>
            </div>
          </section>
        </template>

        <!-- Step 2: Select Part -->
        <template #part>
          <section class="px-4" v-if="selectedCategory">
            <div class="mb-4 flex items-center gap-4">
              <Button variant="outline" type="button" @click="selectCategory(null)">
                <Icon name="chevronLeft" /> Back</Button
              >
              <Label class="text-muted-foreground text-base"> {{ selectedCategory.code }} </Label>
            </div>

            <div class="space-y-3">
              <Button
                type="button"
                variant="outline"
                v-for="part in selectedCategory.parts"
                @click="selectPart(part)"
                :key="part.id"
                class="flex h-fit w-full items-center justify-between py-3"
              >
                <span>{{ part.code }}</span>
                <Icon name="chevronRight" />
              </Button>
            </div>
          </section>
        </template>

        <!-- Step 3: Part details -->
        <template #details>
          <section class="space-y-4 px-4" v-if="selectedPart">
            <div class="mb-4 flex items-center gap-4">
              <Button variant="outline" type="button" @click="selectPart(null)">
                <Icon name="chevronLeft" /> Back</Button
              >
              <Label class="text-muted-foreground text-base"> {{ selectedPart.code }} </Label>
            </div>

            <!-- Location details -->
            <div v-if="selectedPart.validLocations && selectedPart.validLocations.length > 0" class="space-y-2">
              <h4>Locations</h4>
              <ul class="flex gap-4">
                <Button
                  v-for="location in selectedPart.validLocations"
                  :key="location.id"
                  type="button"
                  variant="outline"
                  :class="
                    cn(
                      'flex-1 justify-center',
                      newPart.locations.includes(location) ? 'bg-primary! text-primary-foreground!' : '',
                    )
                  "
                  @click="handleLocationToggle(location)"
                >
                  <span>
                    {{
                      location.code
                        .split("_")
                        .map((word) => word[0]?.toUpperCase() || "")
                        .join("")
                    }}
                  </span>
                </Button>
              </ul>
              <div class="text-muted-foreground flex justify-between text-xs">
                <span>FL = Front Left</span>
                <span>FR = Front Right</span>
                <span>RL = Rear Left</span>
                <span>RR = Rear Right</span>
              </div>
            </div>

            <!-- Custom Details -->
            <div>
              <h3>Custom Details</h3>
              <input type="text" class="inputField" placeholder="eg, Part name" v-model="newPart.label" />
            </div>

            <Button type="button" @click="addPart" variant="default" class="h-fit w-full">
              <Icon name="check" /> Add {{ selectedPart.code }}</Button
            >
          </section>
        </template>
      </DrawerTabContent>

      <DrawerFooter class="">
        <DrawerClose as-child @click="handleCancel">
          <Button variant="outline">Cancel</Button>
        </DrawerClose>
      </DrawerFooter>
    </DrawerContent>
  </Drawer>
</template>
