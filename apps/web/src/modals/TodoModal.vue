<script setup lang="ts">
import VehicleSelect from "@/components/forms/VehicleSelect.vue";

import { useTodoCreate, useTodoUpdate } from "@/lib/queries/todos/todo-mutations";
import { useCurrentVehicle } from "@/lib/composables/useCurrentVehicle";
import { useModalStore } from "@/stores/modal";
import { todoSchema, type TodoSchemaType } from "@repo/validation";
import { computed, reactive, ref, useTemplateRef, watch } from "vue";
import { toast } from "vue-sonner";
import { useTodoById } from "@/lib/queries/todos/todo-queries";
import type { FormSubmitEvent } from "@nuxt/ui";
import DateInputNuxt from "@/components/forms/DateInputNuxt.vue";
const { currentVehicle } = useCurrentVehicle();
import { useVehicleInfoById } from "@/lib/composables/useVehicles.ts";

const modalStore = useModalStore();
const isModalOpen = computed(() => modalStore.isOpen && modalStore.type === "createTodo");

const { data: editableTodo } = useTodoById(computed(() => (isModalOpen.value ? modalStore.itemId : undefined)));

const creatingNew = computed(() => !editableTodo.value);
const handleClose = () => modalStore.onClose();

const { mutateAsync: createTodo } = useTodoCreate();
const { mutateAsync: updateTodo } = useTodoUpdate();

const showDueOptions = ref(false);

const initialState = (): TodoSchemaType => ({
  vehicleId: currentVehicle.value?.vehicleData.id || "",
  title: "",
  description: "",
  dueDate: undefined,
  dueOdometer: undefined,
});

const formState = reactive<TodoSchemaType>(initialState());
const formRef = useTemplateRef("form");

const { odometerUnit, odometer } = useVehicleInfoById(computed(() => formState.vehicleId));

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
});

async function onSubmit(event: FormSubmitEvent<TodoSchemaType>) {
  switch (creatingNew.value) {
    case true:
      await createNewTodo(event.data);
      break;
    case false:
      await updateTodoData(event.data);
      break;
  }
}

async function createNewTodo(data: TodoSchemaType) {
  await createTodo(data, {
    onSuccess: () => {
      toast.success("Todo created successfully");
      handleClose();
    },
    onError: (error) => {
      toast.error("Error creating todo");
      console.error("❌ Creating Todo API Error: ", error);
    },
  });
}

async function updateTodoData(data: TodoSchemaType) {
  if (!editableTodo.value?.id) return;

  await updateTodo(
    { todoId: editableTodo.value?.id, data },
    {
      onSuccess: () => {
        toast.success("Todo updated successfully");
        handleClose();
      },
      onError: (error) => {
        toast.error("Error updating todo");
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
    :title="creatingNew ? 'Create To-do' : 'Edit To-do'"
    iconType="todo"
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
        data-cy="submit-btn"
        :label="creatingNew ? 'Create' : 'Save changes'"
        class="ml-auto w-full justify-center sm:w-auto"
      />
    </template>
  </ResponsiveFormDialog>
</template>
