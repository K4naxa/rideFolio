<script setup lang="ts">
import NotesList from "@/components/notes/NotesList.vue";
import { useAllNotes } from "@/lib/queries/notes/note-queries.ts";
import { useModalStore } from "@/stores/modal.ts";
import { computed } from "vue";

import Button from "../../components/ui/button/Button.vue";

import Input from "../../components/ui/input/Input.vue";
import Icon from "@/components/icons/Icon.vue";

import MainContentWrapper from "@/Layouts/MainContentWrapper.vue";
import ResponsivePopover from "@/components/forms/ResponsivePopover.vue";
import VehicleSelect from "@/components/forms/VehicleSelect.vue";
import { useCurrentUser } from "@/lib/composables/useCurrentUser.ts";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { useFilters } from "@/lib/composables/useFilters.ts";
import MobileHeader from "@/Layouts/AuthLayout/MobileHeader.vue";
import { Spinner } from "@/components/ui/spinner";

const { data: notes, isLoading } = useAllNotes();

const { usersOwnVehicles } = useCurrentUser();

const modalStore = useModalStore();

const TYPE_FILTERS = [
  { type: "pinned", label: "Pinned" },
  { type: "own", label: "Own vehicles" },
];
type NoteFilterTypes = (typeof TYPE_FILTERS)[number]["type"];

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
      if (!note.title?.toLowerCase().includes(qr) && !note.content?.toLowerCase().includes(qr)) return false;
    }

    // Type filters
    if (activeTypes.value.length > 0) {
      const types = activeTypes.value;
      if (types.includes("pinned") && !note.pinned) return false;
      if (types.includes("own") && !usersOwnVehicles.value.some((v) => v.vehicleData.id === note.vehicle.id))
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
          <UChip :show="vehicleIdFilter" text="1" size="3xl">
            <UButton color="neutral" leading-icon="i-lucide-filter" square variant="outline" />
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

      <UButton variant="outline" leading-icon="i-lucide-plus" square @click="modalStore.onOpen('createNote')" />
    </template>
  </MobileHeader>

  <MainContentWrapper class="flex flex-1 flex-col lg:pt-20">
    <header class="mb-4 hidden justify-between gap-4 md:flex">
      <h1>Your Notes</h1>

      <Button variant="default" class="" @click="modalStore.onOpen('createNote')">
        <Icon name="plus" />
        Create Note
      </Button>
    </header>

    <!-- controls -->
    <div class="mb-4 flex w-full flex-col justify-between gap-4 md:flex-row">
      <!--      Type filters-->
      <div class="flex items-center gap-2">
        <Button size="sm" class="rounded-full" :variant="allTypesActive ? 'default' : 'outline'" @click="clearTypes">
          All
        </Button>

        <Button
          v-for="type in TYPE_FILTERS"
          :key="type.type"
          size="sm"
          class="rounded-full"
          :variant="isTypeActive(type.type) ? 'default' : 'outline'"
          @click="toggleType(type.type)"
        >
          {{ type.label }}
        </Button>
      </div>
      <div class="order-first flex items-center gap-2 md:order-last">
        <UInput
          leading-icon="i-lucide-search"
          size="lg"
          v-model="searchQuery"
          type="text"
          class="w-full max-w-96"
          placeholder="Search..."
        />
        <ResponsivePopover title="Filters">
          <template #trigger>
            <UChip :show="vehicleIdFilter" text="1" size="3xl">
              <UButton
                variant="outline"
                color="neutral"
                active-color="primary"
                :active="vehicleIdFilter"
                size="lg"
                class="relative hidden md:flex"
                leading-icon="i-lucide-filter"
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
      </div>
    </div>

    <div class="w-full">
      <!-- ── Loading skeletons ────────────────────────────────────── -->
      <div v-if="isLoading" class="flex flex-col">
        <Spinner />
      </div>

      <!-- ── Empty state ──────────────────────────────────────────── -->
      <Empty v-else-if="filteredNotes.length === 0" class="mt-20">
        <EmptyHeader>
          <EmptyMedia variant="icon" class="bg-notes text-notes-foreground">
            <Icon name="notes" />
          </EmptyMedia>
          <EmptyTitle>No notes found</EmptyTitle>
          <EmptyDescription>
            {{
              hasActiveFilters ? "Try adjusting your filters or search query." : "Get started by creating a new note!"
            }}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button v-if="hasActiveFilters" variant="outline" size="sm" class="mt-5" @click="clearAllFilters">
            Clear filters
          </Button>
        </EmptyContent>
      </Empty>

      <!--      Notes list -->
      <NotesList v-if="filteredNotes && filteredNotes.length > 0" :notes="filteredNotes" />
    </div>
  </MainContentWrapper>
</template>
