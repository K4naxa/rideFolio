<script setup lang="ts">
import { computed } from "vue";
import { useRouter } from "vue-router";
import { toast } from "vue-sonner";
import { ErrorMessage, Field, useForm } from "vee-validate";
import { Car, Lock } from "@lucide/vue";

import Button from "@/components/ui/button/Button.vue";
import Card from "@/components/ui/card/Card.vue";
import CardContent from "@/components/ui/card/CardContent.vue";
import CardDescription from "@/components/ui/card/CardDescription.vue";
import CardHeader from "@/components/ui/card/CardHeader.vue";
import CardTitle from "@/components/ui/card/CardTitle.vue";
import Separator from "@/components/ui/separator/Separator.vue";
import FormInput from "@/components/forms/FormInput.vue";
import type { ResponsiveSelectOption } from "@/components/forms/ResponsiveSelect.vue";
import ResponsiveSelect from "@/components/forms/ResponsiveSelect.vue";
import { type IconProps } from "@/components/icons/Icon.vue";
import UploadImage from "@/components/ui/UploadImage.vue";
import DialogFooter from "@/components/ui/dialog/DialogFooter.vue";
import Spinner from "@/components/ui/spinner/Spinner.vue";

import { useVehicleCreate } from "@/lib/queries/vehicles/vehicle-mutations";
import { useVehicleTypes } from "@/lib/queries/vehicles/vehicle-queries";

import { CreateVehicleSchema, FUEL_TYPES, getOdometerUnit, ODOMETER_TYPES } from "@repo/validation";
import { useCurrentUser } from "@/lib/composables/useCurrentUser.ts";
import { useAuth } from "@/lib/authClient.ts";

const router = useRouter();
const auth = useAuth();

const { canCreateVehicle, isLoadingUser, entitlements } = useCurrentUser();
const { mutateAsync: createVehicleAsync, isPending: isCreatingVehicle } = useVehicleCreate();
const { data: vehicleTypes } = useVehicleTypes();

const { handleSubmit, values } = useForm({
  validationSchema: CreateVehicleSchema,
  name: "Onboarding - Add Vehicle",
});

const vehicleTypeOptions = computed<ResponsiveSelectOption<string>[]>(() =>
  (vehicleTypes?.value ?? []).map((type) => ({
    value: type.code,
    label: type.code,
    icon: (type.icon as IconProps["name"]) ?? "otherVehicle",
  })),
);

const odometerTypeOptions = computed<ResponsiveSelectOption<string>[]>(() =>
  Object.values(ODOMETER_TYPES).map((type) => ({
    value: type.code,
    label: type.label,
  })),
);

const fuelTypeOptions = computed<ResponsiveSelectOption<string>[]>(() =>
  Object.values(FUEL_TYPES).map((type) => ({
    value: type.code,
    label: type.label,
  })),
);

async function skipOnboarding() {
  try {
    await auth.setOnboardingCompleted();
    await router.push({ name: "Dashboard" });
  } catch (error) {
    toast.error("Failed to complete onboarding. Please try again.");
    console.error(error);
  }
}

const onSubmitVehicle = handleSubmit(async (inputValues) => {
  try {
    const newVehicle = await createVehicleAsync(inputValues);
    await auth.setOnboardingCompleted();

    await router.push(`/vehicles/${newVehicle.newVehicleId}`);
  } catch (error) {
    toast.error("Failed to create vehicle. Please try again.");
    console.error(error);
  }
});
</script>

<template>
  <Card class="mx-auto w-full max-w-2xl overflow-hidden transition-all duration-300">
    <CardHeader>
      <CardTitle class="flex items-center gap-2 text-xl">
        <Car class="text-primary h-5 w-5" />
        Add your first vehicle
      </CardTitle>
      <CardDescription>Enter the basic details to get started tracking your rides.</CardDescription>
    </CardHeader>

    <!-- Plan limit reached -->
    <CardContent v-if="!isLoadingUser && !canCreateVehicle" class="space-y-4 py-8 text-center">
      <Lock class="text-muted-foreground mx-auto h-10 w-10" />
      <p class="font-medium">Vehicle limit reached</p>
      <p class="text-muted-foreground text-sm">
        Your current plan allows up to
        {{ entitlements?.maxVehicles }}
        {{ entitlements?.maxVehicles === 1 ? "vehicle" : "vehicles" }}. Upgrade your plan to add more.
      </p>
      <Button variant="outline" @click="skipOnboarding">Go to Dashboard</Button>
    </CardContent>

    <form v-else-if="!isLoadingUser && canCreateVehicle" class="space-y-8" @submit="onSubmitVehicle">
      <CardContent class="space-y-8">
        <Field v-slot="{ value, handleChange }" name="image">
          <UploadImage title="Upload a picture" :value="value" @change="handleChange" data-cy="image" />
          <ErrorMessage name="image" class="text-destructive mt-1 ml-1 text-sm" />
        </Field>

        <div class="space-y-4">
          <h3 class="text-muted-foreground flex items-center gap-2 text-sm font-medium tracking-wide uppercase">
            basic details
          </h3>

          <div class="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <FormInput placeholder="Nickname *" name="name" type="text" data-cy="name" autocomplete="off" />

            <Field v-slot="{ value, handleChange }" name="type">
              <div>
                <ResponsiveSelect
                  :options="vehicleTypeOptions"
                  :modelValue="value"
                  @update:model-value="handleChange"
                  placeholder="Select vehicle type *"
                  title="Vehicle type"
                  triggerClass="inputField"
                />
                <ErrorMessage name="type" class="text-destructive mt-1 ml-1 text-sm" data-cy="type-error" />
              </div>
            </Field>
          </div>

          <div class="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <FormInput placeholder="Make" name="make" type="text" data-cy="make" autocomplete="off" />
            <FormInput placeholder="Model" name="model" type="text" data-cy="model" autocomplete="off" />
          </div>

          <div class="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <FormInput
              placeholder="Year"
              type="number"
              name="year"
              autocomplete="off"
              :min="1900"
              :max="new Date().getFullYear()"
              data-cy="year"
            />

            <Field v-slot="{ value, handleChange }" name="odometerType">
              <div>
                <ResponsiveSelect
                  :options="odometerTypeOptions"
                  :modelValue="value"
                  @update:model-value="handleChange"
                  placeholder="Odometer type"
                  title="Odometer type"
                  triggerClass="inputField"
                />
                <ErrorMessage
                  name="odometerType"
                  class="text-destructive mt-1 ml-1 text-sm"
                  data-cy="odometer-type-error"
                />
              </div>
            </Field>
          </div>
        </div>

        <div class="space-y-2">
          <h3 class="text-muted-foreground flex items-center gap-2 text-sm font-medium tracking-wide uppercase">
            specific details
          </h3>

          <div class="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <FormInput placeholder="VIN" toUpperCase name="vin" type="text" data-cy="vin" autocomplete="off" />
            <FormInput
              placeholder="License plate"
              toUpperCase
              name="licensePlate"
              type="text"
              autocomplete="off"
              data-cy="license-plate"
              :maxLength="10"
            />
          </div>
        </div>

        <div class="space-y-4">
          <div>
            <h4 class="mb-2">Technical details</h4>
            <Separator />
          </div>

          <div class="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <FormInput
              placeholder="Odometer"
              name="odometer"
              type="number"
              autocomplete="off"
              :min="0"
              input-mode="numeric"
              :suffix="getOdometerUnit(values.odometerType)"
              data-cy="odometer"
            />

            <Field v-slot="{ value, handleChange }" name="fuelType">
              <div>
                <ResponsiveSelect
                  :options="fuelTypeOptions"
                  :modelValue="value"
                  @update:model-value="handleChange"
                  placeholder="Fuel type"
                  title="Fuel type"
                  triggerClass="inputField"
                />
                <ErrorMessage name="fuelType" class="text-destructive mt-1 ml-1 text-sm" data-cy="fuel-type-error" />
              </div>
            </Field>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" class="w-full sm:w-auto" @click="skipOnboarding">Skip</Button>

          <Button
            type="button"
            variant="submit"
            data-cy="submit"
            :disabled="isCreatingVehicle"
            @click="onSubmitVehicle"
          >
            <template v-if="isCreatingVehicle">
              <Spinner />
              Creating…
            </template>
            <template v-else>Create Vehicle</template>
          </Button>
        </DialogFooter>
      </CardContent>
    </form>
  </Card>
</template>
