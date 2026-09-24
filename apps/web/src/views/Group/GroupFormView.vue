<script setup lang="ts">
import { computed, ref, useTemplateRef } from "vue";
import { useRouter } from "vue-router";
import { groupSchema, type GroupDetails, type GroupInput } from "@repo/validation";
import type { FormSubmitEvent } from "@nuxt/ui";
import { useToast } from "@nuxt/ui/composables";
import { useGroupCreate, useGroupUpdate } from "@/lib/queries/groups/group-mutations";
import { useGroupDetails } from "@/lib/queries/groups/group-queries";
import { useVehicleAccess } from "@/lib/composables/useVehicleAccess";
import { useRecordForm } from "@/lib/composables/useRecordForm";
import { useResponsiveFormNavigation } from "@/lib/composables/useResponsiveFormNavigation.ts";
import { applyServerError } from "@/lib/api";
import { AppIcons } from "@/assets/AppIcons.ts";
import ResponsiveFormDialog from "@/components/forms/ResponsiveFormDialog.vue";
import FormError from "@/components/forms/FormError.vue";
import VehicleMultiSelect from "@/components/vehicle-select/VehicleMultiSelect.vue";

/** The group to edit, from `/groups/:id/edit`. Absent on `/groups/new`. */
const props = defineProps<{ id?: string }>();

const router = useRouter();
const toast = useToast();
const { goBack } = useResponsiveFormNavigation(router);

const { data: group } = useGroupDetails(computed(() => props.id));
const { ownedVehicles } = useVehicleAccess();

const { mutateAsync: createGroup } = useGroupCreate();
const { mutateAsync: updateGroup } = useGroupUpdate();

const formRef = useTemplateRef("form");
const formError = ref<string | null>(null);

// The schema allows a null description; the textarea only takes a string.
const { formState, isNew } = useRecordForm<GroupDetails, GroupInput & { description: string }>({
  id: computed(() => props.id),
  record: group,
  defaults: () => ({
    name: "",
    description: "",
    vehicleIds: [],
    membersCanAddVehicles: false,
  }),
  toFormState: (groupData) => ({
    name: groupData.name,
    description: groupData.description ?? "",
    vehicleIds: groupData.vehicles.map(({ vehicle }) => vehicle.id),
    membersCanAddVehicles: groupData.rules.membersCanAddVehicles,
  }),
});

/*
  Keyed off the route (isNew), not off the loaded record: creating offers your
  own vehicles, editing offers the group's. Getting it wrong for the length of a
  fetch would show the wrong list on a deep link.
*/
const pickerVehicles = computed(() =>
  isNew.value ? ownedVehicles.value : (group.value?.vehicles.map(({ vehicle }) => vehicle) ?? []),
);
// Unticking a group vehicle only takes effect on save, so say so.
const removedVehicleNames = computed(() =>
  isNew.value
    ? []
    : (group.value?.vehicles ?? [])
        .filter(({ vehicle }) => !formState.vehicleIds.includes(vehicle.id))
        .map(({ vehicle }) => vehicle.name),
);

async function onSubmit(event: FormSubmitEvent<GroupInput>) {
  formError.value = null;
  try {
    if (isNew.value) {
      const { newGroupId } = await createGroup(event.data);
      toast.add({ title: "Group created", color: "success" });
      /*
        `replace`, so Back from the new group goes wherever the user came from
        rather than into the form that just created it.
      */
      void router.replace("/groups/" + newGroupId);
    } else if (group.value) {
      // useGroupUpdate toasts on success itself.
      await updateGroup({ groupId: group.value.id, values: event.data });
      goBack();
    }
  } catch (error) {
    applyServerError(error, formRef, formError);
  }
}
</script>

<template>
  <ResponsiveFormDialog
    :open="true"
    @close="goBack()"
    :title="isNew ? 'New group' : 'Edit group'"
    eyebrow="Group"
    eyebrow-class="text-primary bg-primary/10"
    icon="users"
    :submit-label="isNew ? 'Create' : 'Save'"
    submit-data-cy="submit-group-btn"
    @submit="formRef?.submit()"
  >
    <UForm ref="form" :schema="groupSchema" :state="formState" @submit="onSubmit" class="flex flex-col gap-4">
      <FormError :message="formError" />

      <UFormField label="Name" name="name" required>
        <template #hint>
          <span class="text-dimmed text-xs tabular-nums">{{ formState.name?.length ?? 0 }} / 50</span>
        </template>
        <UInput v-model="formState.name" placeholder="Family garage" maxlength="50" class="w-full" />
      </UFormField>

      <UFormField label="Description" name="description">
        <UTextarea
          v-model="formState.description"
          placeholder="Who's in it and what it's for"
          maxlength="300"
          autoresize
          class="w-full"
        />
      </UFormField>

      <UFormField name="membersCanAddVehicles">
        <USwitch
          v-model="formState.membersCanAddVehicles"
          label="Members can add vehicles"
          description="They can share their own vehicles here. A vehicle can be removed by its owner or an admin."
          class="rounded-lg border border-default px-3.5 py-3"
        />
      </UFormField>

      <UEmpty
        v-if="pickerVehicles.length === 0"
        size="sm"
        variant="naked"
        :icon="AppIcons.car"
        :title="isNew ? 'No vehicles to share yet' : 'No vehicles in this group'"
        :description="isNew ? 'You can create the group now and add vehicles later.' : undefined"
      />
      <UFormField
        v-else
        name="vehicleIds"
        :label="isNew ? 'Share vehicles' : 'Vehicles'"
        :help="isNew ? 'You can add more later from the group page.' : undefined"
      >
        <VehicleMultiSelect
          v-model="formState.vehicleIds"
          :vehicles="pickerVehicles"
          :placeholder="isNew ? 'Select vehicles to share' : 'No vehicles'"
          :title="isNew ? 'Share vehicles' : 'Group vehicles'"
        />
        <p v-if="removedVehicleNames.length" class="text-error mt-2 text-xs">
          {{ removedVehicleNames.join(", ") }} will be removed from the group when you save.
        </p>
      </UFormField>

      <button type="submit" class="hidden" />
    </UForm>

    <template #footer>
      <UButton
        @click="formRef?.submit()"
        loading-auto
        color="primary"
        variant="solid"
        data-cy="submit-group-btn"
        :label="isNew ? 'Create group' : 'Save changes'"
        class="ml-auto w-full justify-center sm:w-auto"
      />
    </template>
  </ResponsiveFormDialog>
</template>
