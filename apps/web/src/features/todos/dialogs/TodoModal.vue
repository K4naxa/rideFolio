<script setup lang="ts">
import { useTodoCreate, useTodoUpdate } from "../queries/todo-mutations";
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle.ts";
import { useModalStore } from "@/stores/modal.ts";
import { computed, reactive, ref, useTemplateRef, watch } from "vue";
import { useTodoById } from "@/features/todos/queries/todo-queries.ts";
import { todoSchema, type TodoInput } from "@repo/validation";
import { useVehicleDisplay } from "@/lib/composables/useVehicleDisplay";
import { useEagerValidation } from "@/lib/composables/useEagerValidation";
import type { FormSubmitEvent } from "@nuxt/ui";
import { AppIcons } from "@/assets/AppIcons.ts";
import { useToast } from "@nuxt/ui/composables";
import ResponsiveFormDialog from "@/components/forms/ResponsiveFormDialog.vue";
import VehicleSelect from "../../../components/vehicle-select/VehicleSelect.vue";

const { currentVehicle } = useCurrentVehicle();

const modalStore = useModalStore();
const isModalOpen = computed(() => modalStore.isOpen && modalStore.type === "createTodo");

const { data: editableTodo } = useTodoById(computed(() => (isModalOpen.value ? modalStore.itemId : undefined)));

const creatingNew = computed(() => !editableTodo.value);
const handleClose = () => modalStore.onClose();

const { mutateAsync: createTodo } = useTodoCreate();
const { mutateAsync: updateTodo } = useTodoUpdate();
const toast = useToast();

const showDueOptions = ref(false);

const initialState = (): TodoInput => ({
  vehicleId: currentVehicle.value?.id || "",
  title: "",
  description: "",
  dueDate: undefined,
  dueOdometer: undefined,
});

const formState = reactive<TodoInput>(initialState());
const formRef = useTemplateRef("form");

const { validateOn, onValidationError, resetValidation } = useEagerValidation();

const { odometerUnit, odometer } = useVehicleDisplay(computed(() => formState.vehicleId));

watch([isModalOpen, editableTodo], ([open, todo]) => {
  if (!open) return;
  if (todo) {
    Object.assign(formState, {
      vehicleId: todo.vehicleId,
      title: todo.title,
      description: todo.description,
      dueDate: todo.dueDate?.date ?? null,
      dueOdometer: todo.dueOdometer?.value,
    });
    showDueOptions.value = !!(todo.dueDate || todo.dueOdometer);
  } else {
    Object.assign(formState, initialState());
    showDueOptions.value = false;
  }
  formRef.value?.clear();
  resetValidation();
});

async function onSubmit(event: FormSubmitEvent<TodoInput>) {
  switch (creatingNew.value) {
    case true:
      await createNewTodo(event.data);
      break;
    case false:
      await updateTodoData(event.data);
      break;
  }
}

async function createNewTodo(data: TodoInput) {
  await createTodo(data, {
    onSuccess: () => {
      toast.add({
        title: "Todo created successfully",
        color: "success",
      });
      handleClose();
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
    { todoId: editableTodo.value?.id, data },
    {
      onSuccess: () => {
        toast.add({
          title: "Todo updated successfully",
          color: "success",
        });
        handleClose();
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
  <ResponsiveFormDialog
    :open="isModalOpen"
    @close="handleClose"
    :title="creatingNew ? 'New to-do' : 'Edit to-do'"
    eyebrow="To-do"
  >
    <UForm
      ref="form"
      :schema="todoSchema"
      :state="formState"
      :validate-on="validateOn"
      @submit="onSubmit"
      @error="onValidationError"
      class="flex flex-col gap-4"
    >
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
        data-cy="submit-btn"
        :label="creatingNew ? 'Create' : 'Save changes'"
        class="ml-auto w-full justify-center sm:w-auto"
      />
    </template>
  </ResponsiveFormDialog>
</template>
