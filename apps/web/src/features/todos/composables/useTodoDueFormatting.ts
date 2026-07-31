import { computed } from "vue";
import type { Todo } from "@repo/validation";
import { useTimeAgo } from "@vueuse/core";
import { formatDate } from "@/lib/utils.ts";

export type TodoDueKind = "date" | "odometer";

export type TodoPrimaryDue = {
  kind: TodoDueKind;
  label: string;
  overdue: boolean;
};

/**
 * A todo can carry both a calendar and an odometer deadline, but list rows show only one:
 * two competing chips per row is what made the list unreadable.
 *
 * Without a usage rate (distance per day) the two are not on a comparable scale, so an
 * overdue signal wins outright and the calendar breaks every remaining tie. Estimating a
 * rate from refill history would only need to change this function.
 */
export function getPrimaryDue(todo: Todo): TodoPrimaryDue | null {
  const dueDate = todo.dueDate;
  const dueOdometer = todo.dueOdometer;

  const odometerLabel = formatOdometerDue(dueOdometer);
  const preferOdometer =
    odometerLabel !== null &&
    (!dueDate || (dueOdometer!.overdue && !dueDate.overdue));

  if (preferOdometer) {
    return {
      kind: "odometer",
      label: `Due ${odometerLabel}`,
      overdue: dueOdometer!.overdue,
    };
  }

  if (dueDate) {
    return {
      kind: "date",
      label: `Due ${formatDate(dueDate.date)}`,
      overdue: dueDate.overdue,
    };
  }

  return null;
}

function formatOdometerDue(dueOdometer: Todo["dueOdometer"]): string | null {
  if (!dueOdometer?.value || dueOdometer.remaining === null) return null;

  const { overdue, remaining, unit } = dueOdometer;
  return overdue
    ? `${Math.abs(remaining).toLocaleString()} ${unit} ago`
    : `in ${remaining.toLocaleString()} ${unit}`;
}

export const useTodoDueFormatting = (todo: Todo) => {
  const isOverdue = computed(() => {
    if (todo.isCompleted) return false;
    return Boolean(todo.dueDate?.overdue || todo.dueOdometer?.overdue);
  });

  // useTimeAgo owns an interval, so it is created once here rather than inside a computed.
  const timeAgo = useTimeAgo(() => todo.dueDate?.date ?? new Date());
  const dueDateAgo = computed(() => (todo.dueDate?.date ? timeAgo.value : null));

  const odometerText = computed(() => formatOdometerDue(todo.dueOdometer));
  const primaryDue = computed(() => getPrimaryDue(todo));

  return { isOverdue, dueDateAgo, odometerText, primaryDue };
};
