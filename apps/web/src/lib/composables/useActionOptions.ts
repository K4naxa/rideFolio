import { computed } from "vue";
import { useRouter } from "vue-router";
import type { IconProps } from "@/components/icons/Icon.vue";

export interface ActionOption {
  label: string;
  description: string;
  icon: IconProps["name"];
  onClick: () => void;
  iconClass: string;
  testid: string;
}

export function useActionOptions() {
  const router = useRouter();

  const actionOptions = computed<ActionOption[]>(() => [
    {
      label: "Fuel refill",
      description: "Track fuel consumption and mileage",
      icon: "droplets",
      onClick: () => void router.push({ name: "RefillNew" }),
      iconClass: "bg-refill/10 text-refill",
      testid: "create-refill-button",
    },
    {
      label: "Service",
      description: "Track service history",
      icon: "service",
      onClick: () => void router.push({ name: "ServiceNew" }),
      iconClass: "bg-service/10 text-service",
      testid: "create-service-button",
    },
    {
      label: "Note",
      description: "Create vehicle spesific note",
      icon: "notes",
      onClick: () => void router.push({ name: "NoteNew" }),
      iconClass: "bg-notes/10 text-notes",
      testid: "create-note-button",
    },
    {
      label: "Todo",
      description: "Add a task to your todo list",
      icon: "todo",
      onClick: () => void router.push({ name: "TodoNew" }),
      iconClass: "bg-todo/10 text-todo",
      testid: "create-todo-button",
    },
  ]);

  return { actionOptions };
}
