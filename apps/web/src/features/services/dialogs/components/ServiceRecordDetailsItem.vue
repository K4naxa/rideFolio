<script setup lang="ts">
import type { ServiceItemView } from "@repo/validation";
import { useUserPreferences } from "@/lib/composables/useUserPreferences";
import { AppIcons } from "@/assets/AppIcons";
import ResponsiveDetails from "@/components/ResponsiveDetails.vue";

defineProps<{
  item: ServiceItemView;
}>();

const isOpen = defineModel<boolean>("open", { default: false });

const { currencySymbol } = useUserPreferences();
</script>

<template>
  <ResponsiveDetails
    :open="isOpen"
    @update:open="(value) => (isOpen = !!value)"
    desktop-content-class="max-w-lg"
    title="Serviced part details"
  >
    <template #trigger>
      <button class="flex w-full text-start items-center gap-3 hover:bg-elevated py-2 px-3 border-b border-default">
        <div class="flex flex-col">
          <span class="truncate font-medium leading-tight">{{ item.rawPartName }}</span>
          <span v-if="item.productName" class="text-sm text-muted">
            {{ item.productName }}
          </span>
          <span v-else class="text-sm text-muted italic">No product set</span>
        </div>
        <div class="ml-auto flex gap-3 items-center">
          <UBadge v-if="item.cost" class="text-sm bg-muted text-muted">
            {{ item.cost ? `${item.cost}${currencySymbol}` : "" }}
          </UBadge>
          <Badge v-else variant="outline" class="border-dashed text-sm"> No cost </Badge>
          <UIcon :name="AppIcons.chevronRight" class="text-muted size-4" />
        </div>
      </button>
    </template>

    <template #header>
      <div>
        <span v-if="item" class="mono-label uppercase text-primary"> Serviced part details </span>
        <h2 class="text-default text-lg font-medium">{{ item.rawPartName }}</h2>
      </div>
    </template>

    <template #body>
      <div class="flex flex-col gap-5">
        <div>
          <AppDetailRow label="Product name" class="border-t-0" :value="item.productName" />
          <AppDetailRow label="Cost" :value="item.cost ? `${item.cost}${currencySymbol}` : undefined" />
          <AppDetailRow label="Positions" v-if="item.positions.length">
            <div class="flex flex-wrap gap-1.5">
              <UBadge
                v-for="position in item.positions"
                :key="position"
                :label="position"
                variant="soft"
                color="neutral"
              />
            </div>
          </AppDetailRow>

          <AppDetailRow orientation="vertical" label="Notes" :value="item.notes" />
        </div>
      </div>
    </template>

    <template #footer>
      <UButton
        color="neutral"
        variant="subtle"
        label="Close"
        class="ml-auto w-full lg:w-auto justify-center"
        size="lg"
        @click="isOpen = false"
      />
    </template>
  </ResponsiveDetails>
</template>
