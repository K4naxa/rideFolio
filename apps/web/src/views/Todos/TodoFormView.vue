<script setup lang="ts">
import { computed, useTemplateRef } from "vue";
import { todoSchema, type Todo, type TodoInput } from "@repo/validation";
import type { FormSubmitEvent } from "@nuxt/ui";
import { useToast } from "@nuxt/ui/composables";
import { useTodoCreate, useTodoUpdate } from "@/features/todos/queries/todo-mutations";
import { useTodoById } from "@/features/todos/queries/todo-queries.ts";
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle.ts";
import { useVehicleDisplay } from "@/lib/composables/useVehicleDisplay";
import { useOverlay } from "@/lib/overlay/overlayRoutes.ts";
import { AppIcons } from "@/assets/AppIcons.ts";
import OverlayPage from "@/lib/overlay/OverlayPage.vue";
import VehicleSelect from "@/components/vehicle-select/VehicleSelect.vue";
import { useRecordForm } from "@/lib/composables/useRecordForm";
import AppFieldChip from "@/components/app/AppFieldChip.vue";
import { formatDate } from "@/lib/utils/date";
import ResponsivePopover from "@/components/forms/ResponsivePopover.vue";
import { formatNumber } from "@/lib/utils";

/** The to-do to edit, from `/todos/:id/edit`. Absent on `/todos/new`. */
const props = defineProps<{ id?: string }>();

const { close } = useOverlay();

const { data: editableTodo } = useTodoById(computed(() => props.id));

// Reads the route's vehicle, or the one on the page this form was opened over.
const { currentVehicle } = useCurrentVehicle();

const { formState, isNew, isDirty, markClean } = useRecordForm<Todo, Partial<TodoInput>>({
  id: computed(() => props.id),
  record: editableTodo,
  defaults: () => ({
    vehicleId: currentVehicle.value?.id || "",
    title: "",
    description: "",
    dueDate: undefined,
    dueOdometer: undefined,
  }),
  toFormState: (todo) => ({
    vehicleId: todo.vehicleId,
    title: todo.title,
    description: todo.description ?? undefined,
    dueDate: todo.dueDate?.date ?? undefined,
    dueOdometer: todo.dueOdometer?.value ?? undefined,
  }),
});

const { mutateAsync: createTodo } = useTodoCreate();
const { mutateAsync: updateTodo } = useTodoUpdate();
const toast = useToast();

const formRef = useTemplateRef("form");

const { odometerUnit, odometer } = useVehicleDisplay(computed(() => formState.vehicleId));

async function onSubmit(event: FormSubmitEvent<TodoInput>) {
  // mutateAsync still rejects after its onError has reported the failure, so the
  // rejection is caught here instead of going unhandled.
  try {
    if (isNew.value) await createNewTodo(event.data);
    else await updateTodoData(event.data);
  } catch {
    // Reported by onError; the form stays open.
  }
}

async function createNewTodo(data: TodoInput) {
  await createTodo(data, {
    onSuccess: () => {
      toast.add({
        title: "Todo created successfully",
        color: "success",
      });
      markClean();
      close();
    },
    onError: (error) => {
      toast.add({
        title: "Error creating todo",
        color: "error",
        icon: AppIcons.error,
      });
      console.error("❌ Creating Todo API Error: ", error);
    },
  });
}

async function updateTodoData(data: TodoInput) {
  if (!editableTodo.value?.id) return;

  await updateTodo(
    { todoId: editableTodo.value.id, data },
    {
      onSuccess: () => {
        toast.add({
          title: "Todo updated successfully",
          color: "success",
        });
        markClean();
        close();
      },
      onError: (error) => {
        toast.add({
          title: "Error updating todo",
          description: "Something went wrong, please try again later.",
          color: "error",
          icon: AppIcons.error,
        });
        console.error("❌ Updating Todo API Error: ", error);
      },
    },
  );
}
</script>

<template>
  <OverlayPage
    dismiss="close"
    :title="isNew ? 'New to-do' : 'Edit to-do'"
    eyebrow="To-do"
    eyebrow-class="text-todo bg-todo/10"
    icon="todo"
    content-class="max-w-xl"
    :dirty="isDirty"
  >
    <UForm ref="form" :schema="todoSchema" :state="formState" @submit="onSubmit" class="flex flex-col gap-4">
      <UFormField label="Vehicle" required name="vehicleId">
        <VehicleSelect
          :disabled="!isNew"
          v-model:value="formState.vehicleId"
          placeholder="Select a vehicle"
          class="w-full"
        />
      </UFormField>

      <UFormField label="Title" required name="title">
        <UInput v-model="formState.title" placeholder="What needs to be done?" class="w-full" />
      </UFormField>

      <UFormField label="Description" name="description" hint="Optional">
        <UTextarea v-model="formState.description" placeholder="Add more details" autoresize class="w-full" />
      </UFormField>

      <div class="flex flex-wrap gap-2.5">
        <UFormField name="DueDate">
          <ResponsivePopover>
            <template #trigger>
              <AppFieldChip
                label="Due date"
                placeholder="Due date"
                :icon="AppIcons.calendar"
                :value="formState.dueDate ? formatDate(formState.dueDate) : undefined"
                icon-tone="error"
                @clear="formState.dueDate = undefined"
              />
            </template>

            <template #content="{ close }">
              <AppCalendarDateInput @selected="close" v-model="formState.dueDate" class="w-full" :disable-past="true" />
              <UButton
                variant="link"
                v-if="formState.dueDate"
                class="ml-auto block"
                @click="formState.dueDate = undefined"
              >
                Clear
              </UButton>
            </template>
          </ResponsivePopover>
        </UFormField>

        <UFormField name="DueOdometer">
          <UPopover title="Due odometer" :content="{ side: 'top' }">
            <AppFieldChip
              label="Due odometer"
              placeholder="Due odometer"
              :icon="AppIcons.consumption"
              :value="formState.dueOdometer ? `${formState.dueOdometer.toLocaleString()} ${odometerUnit}` : undefined"
              icon-tone="error"
              @clear="formState.dueOdometer = undefined"
            />

            <template #content="{ close }">
              <AppNumberInput
                autofocus
                v-model="formState.dueOdometer"
                class="w-full"
                :placeholder="odometer ? formatNumber(odometer) : 'Enter odometer value'"
              >
                <template #trailing> {{ odometerUnit }} </template>
              </AppNumberInput>
              <UButton
                variant="link"
                color="neutral"
                size="sm"
                v-if="formState.dueOdometer"
                class="mt-2 ml-auto w-full justify-center"
                @click="
                  () => {
                    formState.dueOdometer = undefined;
                    close();
                  }
                "
              >
                Clear
              </UButton>
            </template>
          </UPopover>
        </UFormField>
      </div>
    </UForm>

    <template #submit>
      <UButton
        @click="formRef?.submit()"
        loading-auto
        color="primary"
        variant="solid"
        data-cy="submit-btn"
        :label="isNew ? 'Create' : 'Save'"
        :aria-label="isNew ? 'Create to-do' : 'Save to-do'"
      />
    </template>
  </OverlayPage>
</template>
