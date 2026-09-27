<script setup lang="ts">
import ResponsiveDialog from "@/components/ResponsiveDialog.vue";
import Icon from "@/components/icons/Icon.vue";
import Button from "@/components/ui/button/Button.vue";
import EmptyDescription from "@/components/ui/empty/EmptyDescription.vue";
import FormInput from "@/components/forms/FormInput.vue";
import Spinner from "@/components/ui/spinner/Spinner.vue";
import VehicleItem from "@/components/vehicles/VehicleItem.vue";
import { useVehicleAccess } from "@/lib/composables/useVehicleAccess";
import { useGroupAddVehicles } from "@/lib/queries/groups/group-mutations";
import type { GroupDetails } from "@repo/validation";
import { ErrorMessage, Field, useForm } from "vee-validate";
import { computed } from "vue";
import { array, cuid, object } from "zod";
import { cn } from "@/lib/utils.ts";
import { useToast } from "@nuxt/ui/composables";

const props = defineProps<{
  open: boolean;
  group: GroupDetails;
}>();
const emit = defineEmits<{ (e: "update:open", value: boolean): void }>();

const { ownedVehicles } = useVehicleAccess();
const { mutateAsync: addVehiclesToGroup } = useGroupAddVehicles();

const filteredVehicles = computed(() =>
  ownedVehicles.value.filter(
    (candidate) => !props.group.vehicles.some(({ vehicle }) => vehicle.id === candidate.id),
  ),
);

const { handleSubmit, isSubmitting } = useForm({
  validationSchema: object({ groupId: cuid(), vehicleIds: array(cuid()) }),
});

const submit = handleSubmit(async (values) => {
  const toast = useToast();
  await addVehiclesToGroup(values, {
    onSuccess() {
      toast.add({
        title: "Vehicles added to the group",
        description: "The vehicles have been added to the group successfully.",
      });
      emit("update:open", false);
    },
    onError() {
      toast.add({
        title: "Failed to add vehicles to the group",
        description: "Please try again later. If the problem persists, contact support.",
      });
    },
  });
});

function handleClose(value: boolean | undefined) {
  if (!value) emit("update:open", false);
  else emit("update:open", value);
}
</script>

<template>
  <ResponsiveDialog
    :open="props.open"
    @update:open="(value) => handleClose(value)"
    title="Add Vehicles"
    eyebrow="Group"
    eyebrow-class="text-primary bg-primary/10"
    icon="users"
  >
    <template #default>
      <FormInput
        type="text"
        name="groupId"
        :initial-value="props.group.id"
        hidden
        autocomplete="off"
      />

      <div class="grid min-h-36">
        <div v-if="filteredVehicles.length < 1" class="place-self-center">
          <EmptyDescription> You don't have any vehicles to add to this group. </EmptyDescription>
        </div>

        <Field v-else v-slot="{ value, handleChange }" name="vehicleIds" class="">
          <ErrorMessage name="vehicleIds" class="text-error mt-1 ml-2 text-sm" />
          <ul class="scrollbar-macos w-full min-w-0 space-y-3 overflow-hidden pb-3">
            <li
              v-for="vehicle in filteredVehicles"
              :key="vehicle.id"
              @click="
                handleChange(
                  value?.includes(vehicle.id)
                    ? value.filter((id: string) => id !== vehicle.id)
                    : [...(value || []), vehicle.id],
                )
              "
              :class="
                cn(
                  'listHover flex cursor-pointer items-center gap-3 rounded border p-2',
                  value?.includes(vehicle.id) ? 'border-primary!' : 'border-default',
                )
              "
            >
              <VehicleItem :vehicle="vehicle" variant="small" />
              <Icon
                name="check"
                class="text-primary mr-2 ml-auto"
                v-show="value?.includes(vehicle.id)"
              />
            </li>
          </ul>
        </Field>
      </div>
    </template>
    <template #footer>
      <Button variant="outline" type="button" @click="emit('update:open', false)"> Cancel </Button>
      <Button
        v-if="filteredVehicles.length > 0"
        type="button"
        @click="submit()"
        :disabled="isSubmitting"
      >
        <span v-if="isSubmitting" class="flex items-center gap-2"> <Spinner /> Adding... </span>
        <span v-else>Add Vehicles</span>
      </Button>
    </template>
  </ResponsiveDialog>
</template>
