<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from "vue";
import { useRouter } from "vue-router";
import { todoSchema, type Todo, type TodoInput } from "@repo/validation";
import type { FormSubmitEvent } from "@nuxt/ui";
import { useToast } from "@nuxt/ui/composables";
import { useTodoCreate, useTodoUpdate } from "@/features/todos/queries/todo-mutations";
import { useTodoById } from "@/features/todos/queries/todo-queries.ts";
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle.ts";
import { useVehicleDisplay } from "@/lib/composables/useVehicleDisplay";
import { useResponsiveFormNavigation } from "@/lib/composables/useResponsiveFormNavigation.ts";
import { AppIcons } from "@/assets/AppIcons.ts";
import ResponsiveFormDialog from "@/components/forms/ResponsiveFormDialog.vue";
import VehicleSelect from "@/components/vehicle-select/VehicleSelect.vue";
import { useRecordForm } from "@/lib/composables/useRecordForm";

/** The to-do to edit, from `/todos/:id/edit`. Absent on `/todos/new`. */
const props = defineProps<{ id?: string }>();

const router = useRouter();
const { goBack } = useResponsiveFormNavigation(router);

const { data: editableTodo } = useTodoById(computed(() => props.id));

// Reads the route's vehicle, or the one on the page this form was opened over.
const { currentVehicle } = useCurrentVehicle();

const { formState, isNew } = useRecordForm<Todo, Partial<TodoInput>>({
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

const showDueOptions = ref(false);

const formRef = useTemplateRef("form");

const { odometerUnit, odometer } = useVehicleDisplay(computed(() => formState.vehicleId));

async function onSubmit(event: FormSubmitEvent<TodoInput>) {
  if (isNew.value) await createNewTodo(event.data);
  else await updateTodoData(event.data);
}

async function createNewTodo(data: TodoInput) {
  await createTodo(data, {
    onSuccess: () => {
      toast.add({
        title: "Todo created successfully",
        color: "success",
      });
      goBack();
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
        goBack();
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

watch(editableTodo, (todo) => {
  if (todo) showDueOptions.value = !!(todo.dueDate || todo.dueOdometer);
});
</script>

<template>
  <ResponsiveFormDialog
    :open="true"
    @close="goBack()"
    :title="isNew ? 'New to-do' : 'Edit to-do'"
    eyebrow="To-do"
    eyebrow-class="text-todo bg-todo/10"
    icon="todo"
    :submit-label="isNew ? 'Create' : 'Save'"
    submit-data-cy="submit-btn"
    @submit="formRef?.submit()"
  >
    <UForm ref="form" :schema="todoSchema" :state="formState" @submit="onSubmit" class="flex flex-col gap-4">
      <UFormField label="Vehicle" required name="vehicleId">
        <VehicleSelect
          :value="formState.vehicleId"
          @valueChange="(value) => (formState.vehicleId = value)"
          placeholder="Select a vehicle"
        />
      </UFormField>
      <UFormField label="Title" required name="title">
        <UInput v-model="formState.title" placeholder="What needs to be done?" class="w-full" />
      </UFormField>
      <UFormField label="Description" name="description">
        <UTextarea v-model="formState.description" placeholder="Add more details" autoresize class="w-full" />
      </UFormField>

      <UCheckbox v-model="showDueOptions" label="Set due information" size="lg" />
      <Transition name="due-options">
        <div v-if="showDueOptions" class="grid grid-rows-[1fr]">
          <div class="min-h-0 overflow-hidden">
            <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
              <UFormField label="Due date" name="dueDate">
                <DateInputNuxt v-model="formState.dueDate" />
              </UFormField>
              <UFormField label="Due odometer" name="dueOdometer">
                <UInput
                  v-model="formState.dueOdometer"
                  type="number"
                  class="w-full"
                  :placeholder="odometer?.toLocaleString()"
                >
                  <template #trailing> {{ odometerUnit }} </template>
                </UInput>
              </UFormField>
            </div>
          </div>
        </div>
      </Transition>
    </UForm>

    <template #footer>
      <UButton
        @click="formRef?.submit()"
        loading-auto
        aria-label="Submit"
        color="primary"
        variant="solid"
        data-cy="submit-btn"
        :label="isNew ? 'Create todo' : 'Save changes'"
        class="ml-auto w-full justify-center sm:w-auto"
      />
    </template>
  </ResponsiveFormDialog>
</template>
