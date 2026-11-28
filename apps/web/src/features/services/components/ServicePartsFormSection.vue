<script setup lang="ts">
import type { ServiceBodyCreate, ServicePartSuggestion } from "@repo/validation";
import { normalizePartName } from "@repo/validation";
import { computed, inject, nextTick, ref, type ComputedRef } from "vue";
import ServicePartForm from "./ServicePartForm.vue";

const formParts = defineModel<ServiceBodyCreate["parts"]>("formParts", {
  required: true,
  default: () => [],
});

const partsList = inject<ComputedRef<ServicePartSuggestion[]>>(
  "partsList",
  computed(() => []),
);

const filteredParts = computed(() => {
  const q = normalizePartName(partNameInput.value);
  if (!q) return [];
  return partsList.value.filter((p) => p.normalizedName.includes(q));
});

const partNameInput = ref("");

function resolveCanonicalId(name: string) {
  const normalized = normalizePartName(name);
  return partsList.value.find((part) => part.normalizedName === normalized)?.canonicalPartId ?? undefined;
}

async function createPart(partName?: string) {
  const name = (partName ?? partNameInput.value).trim();
  if (!name) return;
  partNameInput.value = "";

  formParts.value.push({
    rawPartName: name,
    canonicalPartId: resolveCanonicalId(name),
    cost: undefined,
    notes: undefined,
    positions: [],
    productName: undefined,
  });

  await nextTick();
}

function onEnter() {
  createPart();
}

function removePart(index: number) {
  formParts.value.splice(index, 1);
}
inject("availablePositions", []);
inject("partsList", []);
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <!-- Matches the UFormField label recipe in vite.config.ts: this heads a field, not a page section. -->
    <h3 class="text-default text-sm font-medium">Serviced parts</h3>
    <!-- part Creation -->

    <div class="mt-1">
      <section class="shrink-0">
        <div class="flex gap-4 lg:flex-row">
          <UInputMenu
            v-model="partNameInput"
            mode="autocomplete"
            create-item
            :items="filteredParts"
            label-key="name"
            value-key="name"
            class="w-full"
            :content="{ hideWhenEmpty: true }"
            placeholder="What parts were serviced?"
            @create="createPart($event)"
            :trailing-icon="false"
            @keydown.enter="onEnter"
            enterkeyhint="send"
          >
            <template #item-trailing="{ item }">
              <span v-if="item.lastUsed" class="text-sm text-dimmed">Previously used</span>
            </template>
          </UInputMenu>

          <UButton
            type="button"
            size="lg"
            :color="partNameInput.length ? 'primary' : 'neutral'"
            :disabled="!partNameInput.trim()"
            @click="createPart()"
            >Add</UButton
          >
        </div>
      </section>
    </div>

    <!-- parts list -->

    <div class="scrollbar-thin relative h-full flex-1 gap-2 overflow-y-auto rounded border mt-3">
      <UEmpty
        variant="naked"
        title="No parts added yet"
        description="You will see your listed parts here once you add them"
        v-if="formParts.length === 0"
      />
      <TransitionGroup name="list" tag="div" class="relative flex lg:max-h-0 min-h-0 flex-col">
        <ServicePartForm
          v-for="(part, index) in formParts"
          :key="part.rawPartName"
          :part="part"
          @remove="removePart(index)"
        />
      </TransitionGroup>
    </div>
  </div>
</template>
