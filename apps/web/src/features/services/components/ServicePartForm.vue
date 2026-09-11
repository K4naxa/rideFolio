<script setup lang="ts">
import { AppIcons } from "@/assets/AppIcons";
import { useUserPreferences } from "@/lib/composables/useUserPreferences";
import {
  normalizePartName,
  serviceItemSchema,
  type ServiceBodyCreate,
  type ServicePartSuggestion,
} from "@repo/validation";
import { computed, inject, ref, type ComputedRef } from "vue";

const { currencySymbol } = useUserPreferences();

const part = defineModel<ServiceBodyCreate["parts"][number]>("part", {
  required: true,
});

const availablePositions = inject<ComputedRef<string[]>>(
  "availablePositions",
  computed(() => []),
);
const partsList = inject<ComputedRef<ServicePartSuggestion[]>>(
  "partsList",
  computed(() => []),
);

const emit = defineEmits<{
  (e: "remove"): void;
}>();

const isPositional = computed<boolean>(() => {
  if (!part.value) return false;

  const item = partsList.value.find(
    (p) =>
      p.canonicalPartId === part.value.canonicalPartId ||
      p.normalizedName === normalizePartName(part.value.rawPartName),
  );

  return !item || (!!item && item.positional);
});

const showDetails = ref(false);
</script>

<template>
  <UCollapsible v-model:open="showDetails" class="py-2 px-3 w-full border-b bg-elevated/50 border-default">
    <div class="flex w-full items-center gap-3">
      <div class="flex w-full">
        <div>
          <p class="truncate font-medium leading-tight">{{ part.rawPartName }}</p>
          <span v-if="part.productName" class="text-sm text-muted">
            {{ part.productName }}
          </span>
          <span v-else class="text-sm text-muted italic">No product set</span>
        </div>
        <div class="ml-auto flex gap-3 items-center">
          <UBadge v-if="part.cost" class="text-sm bg-muted/50 text-muted">
            {{ part.cost ? `${part.cost}${currencySymbol}` : "" }}
          </UBadge>
          <Badge v-else variant="outline" class="border-dashed text-sm"> No cost </Badge>
          <UIcon
            :name="AppIcons.chevronDown"
            class="transition-transform duration-200"
            :class="{ 'rotate-180': showDetails }"
          />
        </div>
      </div>
    </div>
    <template #content>
      <div class="mt-2 flex flex-col items-center gap-3">
        <UForm :state="part" :schema="serviceItemSchema" class="w-full flex flex-col gap-3">
          <UFormField name="productName" label="Product Name">
            <UInput v-model="part.productName" placeholder="Product name" class="w-full" />
          </UFormField>

          <UFormField name="cost" label="Cost">
            <AppNumberInput v-model="part.cost" type="number" placeholder="0.00" class="w-full" />
          </UFormField>

          <UFormField v-if="isPositional" name="positions" label="Positions">
            <USelect
              v-model="part.positions"
              variant="subtle"
              placeholder="Select which positions were serviced"
              :items="availablePositions"
              multiple
              class="w-full"
            >
              <template #item-label="{ item }">
                <span class="text-sm">{{ item.toLocaleLowerCase() }}</span>
              </template>
            </USelect>
          </UFormField>

          <UFormField name="notes" label="Notes" class="flex-1">
            <UTextarea v-model="part.notes" placeholder="Notes" class="w-full" />
          </UFormField>
        </UForm>

        <UButton variant="subtle" size="sm" class="w-full justify-center" color="error" @click="emit('remove')">
          <UIcon :name="AppIcons.trash" class="size-5" />
          Remove part
        </UButton>
      </div>
    </template>
  </UCollapsible>
</template>
