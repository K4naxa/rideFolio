<script setup lang="ts">
import { computed } from "vue";
import { Lock } from "@lucide/vue";

import Button from "@/components/ui/button/Button.vue";
import ResponsiveSelect, { type ResponsiveSelectOption } from "@/components/forms/ResponsiveSelect.vue";
import { type IconProps } from "@/components/icons/Icon.vue";

import { useVehicleTypes } from "@/lib/queries/vehicles/vehicle-queries";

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

const vehicleTypeOptions = computed<ResponsiveSelectOption<string>[]>(() =>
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
        <h1 class="text-2xl font-semibold tracking-tight md:text-3xl">Add your first ride</h1>
        <p class="text-muted-foreground mt-1.5 text-[15px]">Just the essentials — you can flesh out the rest after.</p>
      </div>

      <div class="space-y-5">
        <UFormField name="image" label="Vehicle image">
          <UFileUpload
            icon="i-lucide-camera"
            label="Drop the vehicles image here"
            description="JPG, PNG, Gif, WEBP (max. 10MB)"
            v-model="formState.image"
            accept="image/*"
            class=""
          />
        </UFormField>

        <UFormField name="name" label="Vehicle name" required>
          <Input
            v-model="formState.name"
            placeholder="What should we call this vehicle? "
            type="text"
            data-cy="name"
            autocomplete="off"
          />
        </UFormField>

        <UFormField name="type" required label="Vehicle type">
          <ResponsiveSelect
            :options="vehicleTypeOptions"
            :modelValue="formState.type"
            placeholder="What type of vehicle is this?"
            title="Select the vehicles type"
            triggerClass="inputField"
            @update:model-value="formState.type = $event"
          />
        </UFormField>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <UFormField name="make" label="Make">
            <Input
              v-model="formState.make"
              placeholder="Toyota..."
              name="make"
              type="text"
              data-cy="make"
              autocomplete="off"
            />
          </UFormField>
          <UFormField name="model" label="Model">
            <Input v-model="formState.model" placeholder="Corolla..." type="text" data-cy="model" autocomplete="off" />
          </UFormField>
        </div>
      </div>
    </template>
  </section>
</template>
