<script setup lang="ts">
import { computed } from "vue";
import { Lock } from "@lucide/vue";

import Button from "@/components/ui/button/Button.vue";
import ResponsiveSelect, { type ResponsiveSelectOption } from "@/components/forms/ResponsiveSelect.vue";
import { type IconProps } from "@/components/icons/Icon.vue";

import { useVehicleTypes } from "@/lib/queries/vehicles/vehicle-queries";
import { AppIcons } from "@/assets/AppIcons.ts";

import type { CreateVehicleSchemaType } from "@repo/validation";

const formState = defineModel<Partial<CreateVehicleSchemaType>>("formState", {
  required: true,
});

defineProps<{
  canCreateVehicle: boolean;
  isLoadingUser: boolean;
  maxVehicles?: number;
}>();

defineEmits<{ (e: "skip"): void }>();

const { data: vehicleTypes } = useVehicleTypes();

const vehicleTypeOptions = computed<ResponsiveSelectOption[]>(() =>
  (vehicleTypes?.value ?? []).map((type) => ({
    value: type.code,
    label: type.code,
    icon: (type.icon as IconProps["name"]) ?? "otherVehicle",
  })),
);
</script>

<template>
  <section class="flex flex-1 flex-col gap-7">
    <!-- Plan limit reached -->
    <div v-if="!isLoadingUser && !canCreateVehicle" class="space-y-4 py-6 text-center">
      <Lock class="text-muted-foreground mx-auto size-10" />
      <p class="font-medium">Vehicle limit reached</p>
      <p class="text-muted-foreground text-sm">
        Your current plan allows up to {{ maxVehicles }} {{ maxVehicles === 1 ? "vehicle" : "vehicles" }}. Upgrade your
        plan to add more.
      </p>
      <Button variant="outline" @click="$emit('skip')">Go to dashboard</Button>
    </div>

    <template v-else>
      <div>
        <h1>Add your first ride</h1>
        <p class="text-muted mt-1.5">Just the essentials. You can flesh out the rest after.</p>
      </div>

      <div class="space-y-5">
        <UFormField name="image" label="Vehicle image">
          <UFileUpload
            :icon="AppIcons.camera"
            label="Drop the vehicles image here"
            description="JPG, PNG, Gif, WEBP (max. 10MB)"
            v-model="formState.image"
            accept="image/*"
            class="[&_svg]:size-5"
          />
        </UFormField>

        <UFormField name="name" label="Vehicle name" required>
          <UInput
            v-model="formState.name"
            placeholder="What should we call this vehicle? "
            type="text"
            data-cy="name"
            autocomplete="off"
            class="w-full"
          />
        </UFormField>

        <UFormField name="type" required label="Vehicle type">
          <ResponsiveSelect
            v-model="formState.type"
            :items="vehicleTypeOptions"
            value-key="value"
            placeholder="What type of vehicle is this?"
            title="Select the vehicles type"
            triggerClass="w-full"
          />
        </UFormField>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <UFormField name="make" label="Make">
            <UInput
              v-model="formState.make"
              placeholder="Toyota..."
              name="make"
              type="text"
              data-cy="make"
              autocomplete="off"
              class="w-full"
            />
          </UFormField>
          <UFormField name="model" label="Model">
            <UInput
              v-model="formState.model"
              placeholder="Corolla..."
              type="text"
              data-cy="model"
              autocomplete="off"
              class="w-full"
            />
          </UFormField>
        </div>
      </div>
    </template>
  </section>
</template>
