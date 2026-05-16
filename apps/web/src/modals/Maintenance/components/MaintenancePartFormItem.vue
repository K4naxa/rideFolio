<script setup lang="ts">
import type { MaintenanceCategoryWithParts, MaintenancePartInput, PartLocation } from "@repo/validation";
import { Badge } from "@/components/ui/badge";
import { AppIcons } from "@/assets/AppIcons.ts";

const props = defineProps<{
  part: MaintenancePartInput;
  partCategories: MaintenanceCategoryWithParts[] | undefined;
}>();

const emit = defineEmits<{
  (e: "remove", groupId: string): void;
  (e: "locationToggle", groupId: string, location: PartLocation): void;
  (e: "labelChange", groupId: string, label: string): void;
}>();

function getPossibleLocations(part: MaintenancePartInput): PartLocation[] {
  return (
    props.partCategories?.flatMap((category) => category.parts).find((p) => p.id === part.partId)?.validLocations || []
  );
}

function isLocationSelected(location: PartLocation, part: MaintenancePartInput): boolean {
  return part.locations.some((loc) => loc.id === location.id);
}
</script>

<template>
  <div class="bg-card mr-1 rounded border p-2.5">
    <div class="flex w-full items-center gap-3">
      <h3 class="truncate">{{ part.partName }}</h3>
      <Badge variant="outline" class="bg-muted text-muted-foreground border-none text-sm">
        {{ part.categoryName }}
      </Badge>

      <UButton
        variant="ghost"
        color="error"
        @click="emit('remove', part.groupId)"
        aria-label="Remove part"
        class="ml-auto"
        size="sm"
        :icon="AppIcons.trash"
      />
    </div>
    <div class="flex items-center gap-3">
      <UInput
        variant="ghost"
        type="text"
        placeholder="Add label or details here.."
        class="w-full"
        size="md"
        :value="part.label"
        @input="emit('labelChange', part.groupId, ($event.target as HTMLInputElement).value)"
      />
    </div>
    <div class="mt-4 flex flex-col" v-if="getPossibleLocations(part).length > 0">
      <span class="text-muted-foreground text-sm"> Select locations:</span>
      <div class="mt-2 flex justify-between gap-2">
        <UButton
          v-for="loc in getPossibleLocations(part)"
          variant="outline"
          activeVariant="subtle"
          color="neutral"
          activeColor="primary"
          :active="isLocationSelected(loc, part)"
          @click="emit('locationToggle', part.groupId, loc)"
          :key="loc.id"
          class="flex-1 justify-center"
        >
          <span class="hidden md:inline">
            {{ loc.name }}
          </span>
          <span class="md:hidden">
            {{
              loc.name
                .split(" ")
                .map((word: string) => word[0]?.toUpperCase() || "")
                .join("")
            }}
          </span>
        </UButton>
      </div>
    </div>
  </div>
</template>
