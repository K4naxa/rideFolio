import { computed } from "vue";
import { useRouter } from "vue-router";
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
  const router = useRouter();

  const actionOptions = computed<ActionOption[]>(() => [
    {
      label: "Fuel refill",
      description: "Log a fuel refill",
      icon: "droplets",
      onClick: () => void router.push({ name: "RefillNew" }),
      iconBg: "bg-refill/10",
      iconColor: "text-refill",
      cypressDataAttr: "create-refill-button",
    },
    {
      label: "Maintenance",
      description: "Log a service",
      icon: "maintenance",
      onClick: () => void router.push({ name: "MaintenanceNew" }),
      iconBg: "bg-maintenance/10",
      iconColor: "text-maintenance",
      cypressDataAttr: "create-maintenance-button",
    },
    {
      label: "Note",
      description: "Add a note",
      icon: "notes",
      onClick: () => void router.push({ name: "NoteNew" }),
      iconBg: "bg-notes/10",
      iconColor: "text-notes",
      cypressDataAttr: "create-note-button",
    },
    {
      label: "Todo",
      description: "Add a task",
      icon: "todo",
      onClick: () => void router.push({ name: "TodoNew" }),
      iconBg: "bg-todo/10",
      iconColor: "text-todo",
      cypressDataAttr: "create-todo-button",
    },
  ]);

  return { actionOptions };
}
