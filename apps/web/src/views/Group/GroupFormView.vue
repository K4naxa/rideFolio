<!--
  GroupFormView.vue - the group form as a route.

  Replaces GroupModal, the last form still built on the raw `Dialog` primitives.
  Two changes at once, then: it moves onto a route, and it moves onto
  ResponsiveFormDialog, so on mobile it gets the same full-screen page shell as
  every other form instead of a desktop dialog squeezed onto a phone.

  Field markup is carried over unchanged. DialogHeader/Title/Description become
  the shell's `title` and `description` props; DialogFooter becomes the `footer`
  slot.
-->
<script setup lang="ts">
import { computed, watch } from "vue";
import { useRouter } from "vue-router";
import { ErrorMessage, Field, useForm } from "vee-validate";
import { groupSchema } from "@repo/validation";
import { useToast } from "@nuxt/ui/composables";
import { useGroupCreate, useGroupUpdate } from "@/lib/queries/groups/group-mutations";
import { useGroupDetails } from "@/lib/queries/groups/group-queries";
import { useVehicleAccess } from "@/lib/composables/useVehicleAccess";
import { useResponsiveFormNavigation } from "@/lib/composables/useResponsiveFormNavigation.ts";
import { cn } from "@/lib/utils.ts";
import ResponsiveFormDialog from "@/components/forms/ResponsiveFormDialog.vue";
import FormInput from "@/components/forms/FormInput.vue";
import Icon from "@/components/icons/Icon.vue";
import Button from "@/components/ui/button/Button.vue";
import Checkbox from "@/components/ui/checkbox/Checkbox.vue";
import Empty from "@/components/ui/empty/Empty.vue";
import EmptyDescription from "@/components/ui/empty/EmptyDescription.vue";
import EmptyTitle from "@/components/ui/empty/EmptyTitle.vue";
import Label from "@/components/ui/label/Label.vue";
import Spinner from "@/components/ui/spinner/Spinner.vue";
import Textarea from "@/components/ui/textarea/Textarea.vue";
import VehicleItem from "@/components/vehicles/VehicleItem.vue";

/** The group to edit, from `/groups/:id/edit`. Absent on `/groups/new`. */
const props = defineProps<{ id?: string }>();

const router = useRouter();
const toast = useToast();
const { goBack } = useResponsiveFormNavigation(router);

/*
  Keyed off the route, not off the loaded record. This drives which vehicle list
  is offered - your own when creating, the group's when editing - so getting it
  wrong for the length of a fetch would show the wrong list on a deep link.
*/
const isEditing = computed(() => !!props.id);

const { data: group } = useGroupDetails(computed(() => props.id));
const { ownedVehicles } = useVehicleAccess();

const { mutateAsync: createGroup } = useGroupCreate();
const { mutateAsync: updateGroup } = useGroupUpdate();

const { handleSubmit, isSubmitting, resetForm } = useForm({
  validationSchema: groupSchema,
  initialValues: {
    name: "",
    description: "",
    vehicleIds: [],
    membersCanAddVehicles: false,
  },
});

// On an edit the record arrives after mount.
watch(group, (groupData) => {
  if (!groupData) return;
  resetForm({
    values: {
      name: groupData.name,
      description: groupData.description || "",
      vehicleIds: groupData.vehicles.map(({ vehicle }) => vehicle.id),
      membersCanAddVehicles: Boolean(groupData.rules.membersCanAddVehicles),
    },
  });
});

const onSubmit = handleSubmit(async (values) => {
  if (group.value) {
    try {
      await updateGroup(
        { groupId: group.value.id, values },
        {
          onSuccess: () => goBack(),
          onError: () => {
            toast.add({
              title: "Failed to update group",
              description: "please try again.",
              color: "error",
            });
          },
        },
      );
    } catch (error) {
      console.error("Error updating group:", error);
    }
  } else {
    await createGroup(values, {
      onSuccess: (data) => {
        toast.add({
          title: "Group created",
          description: "Your group has been created successfully.",
          color: "success",
        });
        /*
          `replace`, so Back from the new group goes wherever the user came from
          rather than into the form that just created it.
        */
        void router.replace("/groups/" + data.newGroupId);
      },
      onError: () => {
        toast.add({
          title: "Failed to create group",
          description: "please try again.",
          color: "error",
        });
      },
    });
  }
});
</script>

<template>
  <ResponsiveFormDialog
    :open="true"
    @close="goBack()"
    :title="group?.name || 'Create a New Group'"
    eyebrow="Group"
    :description="
      isEditing
        ? 'Edit your group details and manage its vehicles and permissions.'
        : 'Fill out the details below to create a new group and start sharing your vehicles.'
    "
    content-class="max-w-4xl"
    :submit-label="isEditing ? 'Save' : 'Create'"
    submit-data-cy="submit-group-btn"
    @submit="onSubmit"
  >
    <form @submit.prevent="onSubmit" class="gaps-md flex flex-col justify-between">
      <!-- Group info -->
      <div class="flex flex-col gap-4">
        <!-- name / type -->
        <FormInput
          name="name"
          type="text"
          label="Name"
          placeholder="Family Group"
          maxlength="50"
          required
        />

        <!-- description -->
        <Textarea
          name="description"
          placeholder="Describe your group"
          :maxlength="200"
          label="Description"
        />
      </div>

      <!-- Member permissions -->
      <div class="overflow-hidden">
        <Label class="text-muted mb-1">Member Permissions</Label>
        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field v-slot="{ value, handleChange }" name="membersCanAddVehicles">
            <label
              class="flex items-center gap-4 rounded border p-3"
              data-cy="membersCanAddVehicles-checkbox"
            >
              <Checkbox :model-value="value" @update:model-value="handleChange" />
              <div>
                <h4>Allow members to add vehicles</h4>
                <p class="text-muted text-sm">
                  Members can add their own vehicles to the group. Only group admins can remove
                  vehicles
                </p>
              </div>
              <ErrorMessage name="membersCanAddVehicles" class="text-error mt-1 ml-2 text-sm" />
            </label>
          </Field>
        </div>
      </div>

      <!-- Vehicles -->
      <div>
        <header class="mb-1 px-0">
          <Label v-if="!isEditing" class="text-muted">Add vehicles</Label>
          <Label v-else class="text-muted">Manage vehicles</Label>
        </header>

        <div class="">
          <Empty v-if="ownedVehicles.length < 1 && !isEditing" class="h-24">
            <EmptyTitle>No vehicles available</EmptyTitle>
            <EmptyDescription>
              You don't have any vehicles to add to this group. Create a vehicle first to add it to
              the group.
            </EmptyDescription>
          </Empty>

          <Field v-else v-slot="{ value, handleChange }" name="vehicleIds" class="">
            <ErrorMessage name="vehicleIds" class="text-error mt-1 ml-2 text-sm" />

            <!-- Add own vehicles if creating -->
            <ul
              v-if="!isEditing"
              class="scrollbar-macos w-full min-w-0 space-y-3 overflow-hidden pb-3"
            >
              <li
                v-for="vehicle in ownedVehicles"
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

            <!-- Manage existing vehicles if editing -->
            <ul v-else class="scrollbar-macos w-full min-w-0 space-y-3 overflow-hidden pb-3">
              <li
                v-for="{ vehicle } in group?.vehicles"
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
      </div>
    </form>

    <template #footer>
      <Button type="button" variant="outline" @click="goBack" data-cy="cancel-group-btn">
        Cancel
      </Button>
      <Button :disabled="isSubmitting" data-cy="submit-group-btn" @click="onSubmit">
        <span v-if="!isSubmitting">
          {{ isEditing ? "Save Changes" : "Create Group" }}
        </span>
        <span v-else>
          <Spinner />
          {{ isEditing ? "Saving…" : "Creating…" }}
        </span>
      </Button>
    </template>
  </ResponsiveFormDialog>
</template>
