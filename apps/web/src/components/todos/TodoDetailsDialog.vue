<script setup lang="ts">
import ResponsiveFormDialog from "@/components/forms/ResponsiveFormDialog.vue";
import Icon from "@/components/icons/Icon.vue";
import VehicleAvatar from "@/components/vehicles/VehicleAvatar.vue";
import { useModalStore } from "@/stores/modal.ts";
import { useVehiclesAll } from "@/lib/queries/vehicles/vehicle-queries.ts";
import { useTodoById } from "@/lib/queries/todos/todo-queries.ts";
import { computed } from "vue";
import { useTodoToggle } from "@/lib/queries/todos/todo-mutations.ts";

const modalStore = useModalStore();

const isOpen = computed(() => modalStore.isOpen && modalStore.type === "todoDetails");
const todoId = computed(() => (isOpen.value ? modalStore.itemId : undefined));

function handleOpenChange(value: boolean) {
  if (!value && modalStore.type === "todoDetails") modalStore.onClose();
}

const { mutateAsync: toggleTodo } = useTodoToggle();
const { data: todo, isLoading } = useTodoById(todoId);

const { data: vehicles } = useVehiclesAll();
const vehicle = computed(() => vehicles.value?.find((v) => v.vehicleData.id === todo.value?.vehicleId)?.vehicleData);

const referenceDate = computed(() => {
  const t = todo.value;
  if (!t) return null;
  if (t.completedData?.date) return new Date(t.completedData.date);
  if (t.createdData?.date) return new Date(t.createdData.date);
  return null;
});

const dateParts = computed(() => {
  const d = referenceDate.value;
  if (!d) return null;
  return {
    day: d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }),
    time: d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }),
  };
});

const dueDateFormatted = computed(() => {
  if (!todo.value?.dueDate?.date) return null;
  return new Date(todo.value.dueDate.date).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
});

const dueOdometerText = computed(() => {
  const d = todo.value?.dueOdometer;
  if (!d) return null;
  if (todo.value?.isCompleted) return `${d.value.toLocaleString()} ${d.unit}`;
  return d.overdue ? `${Math.abs(Number(d.remaining))} ${d.unit} ago` : `in ${d.remaining} ${d.unit}`;
});

function handleEdit() {
  if (!todo.value) return;
  modalStore.onOpen("createTodo", todo.value.id);
}
</script>

<template>
  <ResponsiveFormDialog
    :open="isOpen"
    @update:open="handleOpenChange"
    title="Task"
    icon="todo"
    icon-type="todo"
    content-class="max-w-xl"
  >
    <template #headerActions>
      <UButton variant="ghost" color="neutral" icon="i-lucide-edit" class="text-muted" square @click="handleEdit" />
    </template>
    <!-- Loading -->
    <div v-if="isLoading" class="flex flex-col items-center justify-center gap-3 py-12">
      <div class="border-primary h-6 w-6 animate-spin rounded-full border-2 border-t-transparent" />
      <span class="text-muted-foreground text-sm">Loading details...</span>
    </div>

    <template v-else-if="todo">
      <!-- Vehicle + date -->
      <div v-if="vehicle" class="flex items-center gap-3">
        <VehicleAvatar :image="vehicle.image" :type="vehicle.type.code" class="h-11 w-14 shrink-0 rounded-lg" />
        <div class="flex min-w-0 flex-1 flex-col">
          <span class="text-foreground truncate text-[15px] leading-tight font-semibold tracking-tight">
            {{ vehicle.name }}
          </span>
          <span class="text-muted-foreground mt-0.5 truncate text-xs">
            {{ [vehicle.make, vehicle.model].filter(Boolean).join(" · ") }}
          </span>
        </div>
        <div v-if="dateParts" class="shrink-0 text-right">
          <div class="text-foreground text-[12.5px] font-medium">{{ dateParts.day }}</div>
          <div class="text-muted-foreground mt-0.5 font-mono text-[11.5px]">{{ dateParts.time }}</div>
        </div>
      </div>

      <!--      Todo: move status tag to modal header-->
      <!-- Status -->
      <!--      <div class="flex flex-wrap items-center gap-1.5">-->
      <!--        <Badge v-if="todo.isCompleted" class="bg-success/10 text-success gap-1 border-transparent">-->
      <!--          <Icon name="circleCheck" size="sm" />-->
      <!--          Completed-->
      <!--        </Badge>-->
      <!--        <Badge v-else-if="isOverdue" class="bg-destructive/10 text-destructive gap-1 border-transparent">-->
      <!--          <Icon name="alert" size="sm" />-->
      <!--          Overdue-->
      <!--        </Badge>-->
      <!--        <Badge v-else class="bg-todo/10 text-todo gap-1 border-transparent">-->
      <!--          <Icon name="circle" size="sm" />-->
      <!--          Open-->
      <!--        </Badge>-->
      <!--      </div>-->

      <!-- Title + description -->
      <div class="bg-elevated/50 flex flex-col gap-2 rounded px-3 py-2.5">
        <h2 class="text-foreground text-lg leading-tight font-medium tracking-tight">{{ todo.title }}</h2>
        <p v-if="todo.description" class="text-foreground/80 text-sm leading-relaxed">
          {{ todo.description }}
        </p>
      </div>

      <div
        v-if="todo.completedData?.odometer"
        class="border-success/30 bg-success/5 flex flex-col rounded-md border px-1.5 py-1"
      >
        <span class="text-success/80 inline-flex items-center gap-1 text-[11px] font-medium tracking-wide uppercase">
          <Icon name="odoDistance" size="sm" />
          Completed at
        </span>
        <span class="text-success inline-flex items-baseline gap-1 text-base font-semibold tracking-tight">
          {{ todo.completedData.odometer.value.toLocaleString() }}
          <span class="text-success/70 text-xs font-medium">{{ todo.completedData.odometer.unit }}</span>
        </span>
      </div>

      <!-- Due / Completed metric tiles -->

      <div v-else class="flex flex-wrap gap-2">
        <div
          v-if="dueDateFormatted"
          class="border-border bg-card flex flex-col gap-1 rounded-md border px-3 py-2.5"
          :class="todo.dueDate?.overdue && !todo.isCompleted && 'border-destructive/40 bg-destructive/5'"
        >
          <span
            class="text-muted-foreground inline-flex items-center gap-1 text-[11px] font-medium tracking-wide uppercase"
            :class="todo.dueDate?.overdue && !todo.isCompleted && 'text-destructive/80'"
          >
            <Icon name="calendar" size="sm" />
            Due date
          </span>
          <span
            class="text-foreground text-sm font-semibold tracking-tight"
            :class="todo.dueDate?.overdue && !todo.isCompleted && 'text-destructive'"
          >
            {{ dueDateFormatted }}
          </span>
        </div>

        <div
          v-if="dueOdometerText"
          class="border-border bg-card flex flex-col gap-1 rounded-md border px-3 py-2.5"
          :class="todo.dueOdometer?.overdue && !todo.isCompleted && 'border-destructive/40 bg-destructive/5'"
        >
          <span
            class="text-muted-foreground inline-flex items-center gap-1 text-[11px] font-medium tracking-wide uppercase"
            :class="todo.dueOdometer?.overdue && !todo.isCompleted && 'text-destructive/80'"
          >
            <Icon name="odoDistance" size="sm" />
            Due odometer
          </span>
          <span
            class="text-foreground text-sm font-semibold tracking-tight"
            :class="todo.dueOdometer?.overdue && !todo.isCompleted && 'text-destructive'"
          >
            {{ dueOdometerText }}
          </span>
        </div>
      </div>

      <!-- Logged by -->

      <span v-if="todo.completedData?.user">
        <UAvatar :src="todo.completedData.user.image?.thumbnail.url" :alt="todo.completedData.user.name" />
        Completed by
        <strong class="text-foreground/80 font-medium">{{ todo.completedData.user.name }}</strong>
      </span>

      <!--      Action buttons-->
      <div>
        <UButton
          v-if="!todo.isCompleted"
          icon="i-lucide-check"
          label="Mark as completed"
          class="mt-4"
          size="lg"
          loading-auto
          @click="toggleTodo({ todoId: todo.id, complete: true })"
        />
        <UButton
          v-else
          icon="i-lucide-x"
          variant="outline"
          color="error"
          label="Undo completion"
          class="mt-4"
          size="lg"
          loading-auto
          @click="toggleTodo({ todoId: todo.id, complete: false })"
        />
      </div>
    </template>
  </ResponsiveFormDialog>
</template>
