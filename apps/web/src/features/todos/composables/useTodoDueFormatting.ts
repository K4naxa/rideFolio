import { computed } from "vue";
import type { BaseTodo } from "@repo/validation";
import { useTimeAgo } from "@vueuse/core";

export const useTodoDueFormatting = (todo: BaseTodo) => {
  const isOverdue = computed(() => {
    if (todo.isCompleted) return false;
    return Boolean(todo.dueDate?.overdue || todo.dueOdometer?.overdue);
  });

  const dueDateAgo = computed(() => {
    if (!todo.dueDate?.date) return null;
    return useTimeAgo(new Date(todo.dueDate.date));
  });

  const odometerText = computed(() => {
    if (!todo.dueOdometer?.value) return null;
    const { overdue, remaining, unit } = todo.dueOdometer;
    return overdue
      ? `${remaining ? Math.abs(remaining) : "—"} ${unit} ago`
      : `in ${remaining} ${unit}`;
  });

  return { isOverdue, dueDateAgo, odometerText };
};
