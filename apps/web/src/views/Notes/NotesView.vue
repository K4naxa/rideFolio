<script setup lang="ts">
import NotesList from "@/components/notes/NotesList.vue";
import { useNotes } from "@/lib/queries/notes/note-queries.ts";
import { useModalStore } from "@/stores/modal.ts";
import { computed } from "vue";

import Button from "../../components/ui/button/Button.vue";

import ResponsivePopover from "@/components/forms/ResponsivePopover.vue";
import VehicleSelect from "../../components/vehicle-select/VehicleSelect.vue";
import { useVehicleAccess } from "@/lib/composables/useVehicleAccess";
import { useFilters } from "@/lib/composables/useFilters.ts";
import MobileHeader from "@/Layouts/AuthLayout/MobileHeader.vue";
import { Spinner } from "@/components/ui/spinner";
import { AppIcons } from "@/assets/AppIcons.ts";

const { data: notes, isLoading } = useNotes();

const { ownedVehicles } = useVehicleAccess();

const modalStore = useModalStore();

const typeFilters = [
  { type: "pinned", label: "Pinned" },
  { type: "own", label: "Own vehicles" },
];
type NoteFilterTypes = (typeof typeFilters)[number]["type"];

const {
  vehicleIdFilter,
  searchQuery,
  activeTypes,
  allTypesActive,
  isTypeActive,
  toggleType,
  hasActiveFilters,
  clearAllFilters,
  clearTypes,
} = useFilters<NoteFilterTypes>({});

const filteredNotes = computed(() => {
  if (!notes.value) return [];

  return notes.value.filter((note) => {
    if (vehicleIdFilter.value && note.vehicle.id !== vehicleIdFilter.value) return false;

    if (searchQuery.value) {
      const qr = searchQuery.value.toLowerCase();
      if (!note.title?.toLowerCase().includes(qr) && !note.content?.toLowerCase().includes(qr))
        return false;
    }

    // Type filters
    if (activeTypes.value.length > 0) {
      const types = activeTypes.value;
      if (types.includes("pinned") && !note.pinned) return false;
      if (
        types.includes("own") &&
        !ownedVehicles.value.some((v) => v.vehicleData.id === note.vehicle.id)
      )
        return false;
    }

    return true;
  });
});
</script>

<template>
  <MobileHeader title="Your Notes">
    <template #actions>
      <ResponsivePopover title="Filters" description="Select custom filters for the timeline view.">
        <template #trigger>
          <UChip :show="!!vehicleIdFilter" text="1" size="3xl">
            <UButton color="neutral" :leading-icon="AppIcons.filter" square variant="outline" />
          </UChip>
        </template>

        <template #content>
          <VehicleSelect
            placeholder="Select a vehicle"
            :value="vehicleIdFilter"
            @value-change="(value: string) => (vehicleIdFilter = value)"
          />
        </template>

        <template #footer="{ close }">
          <Button
            variant="outline"
            @click="
              clearAllFilters();
              close();
            "
          >
            Clear filters
          </Button>
        </template>
      </ResponsivePopover>

      <UButton
        variant="outline"
        :leading-icon="AppIcons.plus"
        square
        @click="modalStore.onOpen('createNote')"
      />
    </template>
  </MobileHeader>

  <UContainer class="flex flex-1 flex-col">
    <header class="mb-4 hidden justify-between gap-4 md:flex">
      <h1>Your Notes</h1>

      <UButton :icon="AppIcons.plus" label="Create Note" @click="modalStore.onOpen('createNote')" />
    </header>

    <!-- controls -->
    <div class="mb-4 flex w-full flex-col justify-between gap-4 md:flex-row">
      <!--      Type filters-->
      <div class="flex items-center gap-2">
        <UButton
          class="shrink-0 rounded-full"
          variant="outline"
          color="neutral"
          activeVariant="solid"
          activeColor="primary"
          :active="allTypesActive"
          @click="clearTypes()"
          label="All"
        />

        <UButton
          v-for="tf in typeFilters"
          :key="tf.type"
          class="shrink-0 rounded-full"
          variant="outline"
          color="neutral"
          activeColor="primary"
          activeVariant="solid"
          :active="isTypeActive(tf.type)"
          @click="toggleType(tf.type)"
        >
          {{ tf.label }}
        </UButton>
      </div>
      <div class="order-first flex items-center gap-2 md:order-last">
        <UInput
          :leading-icon="AppIcons.search"
          size="lg"
          v-model="searchQuery"
          type="text"
          class="w-full max-w-96"
          placeholder="Search..."
        />
        <ResponsivePopover title="Filters">
          <template #trigger>
            <UChip :show="!!vehicleIdFilter" text="1" size="3xl">
              <UButton
                variant="outline"
                color="neutral"
                active-color="primary"
                :active="!!vehicleIdFilter"
                size="lg"
                class="relative hidden md:flex"
                :leading-icon="AppIcons.filter"
                label="Filters"
              />
            </UChip>
          </template>

          <template #content>
            <div class="gaps-sm flex flex-col md:w-sm">
              <div>
                <VehicleSelect
                  placeholder="Select a vehicle"
                  :value="vehicleIdFilter"
                  @value-change="(value: string) => (vehicleIdFilter = value)"
                />
              </div>
            </div>
          </template>

          <template #footer="{ close }">
            <UButton
              variant="outline"
              color="neutral"
              size="lg"
              label="Clear filters"
              @click="
                clearAllFilters();
                close();
              "
            />
          </template>
        </ResponsivePopover>
      </div>
    </div>

    <div class="w-full">
      <!-- ── Loading skeletons ────────────────────────────────────── -->
      <div v-if="isLoading" class="flex flex-col">
        <Spinner />
      </div>

      <!-- ── Empty state ──────────────────────────────────────────── -->
      <UEmpty
        v-else-if="filteredNotes.length === 0"
        class="mt-6"
        title="No notes found"
        :description="
          hasActiveFilters
            ? 'Try adjusting your filters or search query.'
            : 'Get started by creating a new note'
        "
        :actions="[
          hasActiveFilters
            ? {
                label: 'Clear filters',
                onClick: clearAllFilters,
                color: 'neutral',
                variant: 'subtle',
              }
            : {
                label: 'Create your first note',
                variant: 'subtle',
                onClick: () => modalStore.onOpen('createNote'),
              },
        ]"
      />

      <!--      Notes list -->
      <NotesList v-if="filteredNotes && filteredNotes.length > 0" :notes="filteredNotes" />
    </div>
  </UContainer>
</template>
