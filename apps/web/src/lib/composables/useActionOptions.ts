import { computed } from "vue";
import { useModalStore } from "@/stores/modal";
import type { IconProps } from "@/components/icons/Icon.vue";

export interface ActionOption {
  label: string;
  description: string;
  icon: IconProps["name"];
  onClick: () => void;
  iconBg: string;
  iconColor: string;
  cypressDataAttr: string;
}

export function useActionOptions() {
  const modalStore = useModalStore();

  const actionOptions = computed<ActionOption[]>(() => [
    {
      label: "Fuel refill",
      description: "Log a fuel refill",
      icon: "droplets",
      onClick: () => modalStore.onOpen("createRefill"),
      iconBg: "bg-refill/10",
      iconColor: "text-refill",
      cypressDataAttr: "create-refill-button",
    },
    {
      label: "Maintenance",
      description: "Log a service",
      icon: "maintenance",
      onClick: () => modalStore.onOpen("createMaintenance"),
      iconBg: "bg-maintenance/10",
      iconColor: "text-maintenance",
      cypressDataAttr: "create-maintenance-button",
    },
    {
      label: "Note",
      description: "Add a note",
      icon: "notes",
      onClick: () => modalStore.onOpen("createNote"),
      iconBg: "bg-notes/10",
      iconColor: "text-notes",
      cypressDataAttr: "create-note-button",
    },
    {
      label: "Todo",
      description: "Add a task",
      icon: "todo",
      onClick: () => modalStore.onOpen("createTodo"),
      iconBg: "bg-todo/10",
      iconColor: "text-todo",
      cypressDataAttr: "create-todo-button",
    },
  ]);

  return { actionOptions };
}
