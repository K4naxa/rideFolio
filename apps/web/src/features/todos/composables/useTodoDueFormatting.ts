import { computed } from "vue";
import type { Todo } from "@repo/validation";
import { useTimeAgo } from "@vueuse/core";
import { formatDate } from "@/lib/utils/date.ts";

export type TodoDueKind = "date" | "odometer";

export type TodoPrimaryDue = {
  kind: TodoDueKind;
  label: string;
  overdue: boolean;
};

export type TodoDueSignal = TodoPrimaryDue & {
  /** Marks which deadline this is, so both can share one line without repeating "Due". */
  icon: "calendar" | "odoDistance";
  /** What is drawn next to the icon — the label is what gets read out. */
  text: string;
};

/**
 * Every deadline a todo carries, calendar first.
 *
 * The counterpart to getPrimaryDue: where a cramped surface picks one, a row with room
 * for both shows both, because a service due "in 500 km" *and* "by March" is two facts
 * and dropping either one hides work. The icons are what keep it readable — without them
 * the two would need the word "Due" twice.
 */
export function getDueSignals(todo: Todo): TodoDueSignal[] {
  const signals: TodoDueSignal[] = [];

  if (todo.dueDate) {
    const text = formatDate(todo.dueDate.date);
    signals.push({
      kind: "date",
      icon: "calendar",
      text,
      label: `Due ${text}`,
      overdue: todo.dueDate.overdue,
    });
  }

  const odometerText = formatOdometerDue(todo.dueOdometer);
  if (odometerText) {
    signals.push({
      kind: "odometer",
      icon: "odoDistance",
      text: odometerText,
      label: `Due ${odometerText}`,
      overdue: todo.dueOdometer!.overdue,
    });
  }

  return signals;
}

/**
 * A todo can carry both a calendar and an odometer deadline, but cramped surfaces show
 * only one: two competing chips is what made the list unreadable.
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
    odometerLabel !== null && (!dueDate || (dueOdometer!.overdue && !dueDate.overdue));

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

/**
 * The distance still to run before an odometer deadline — "in 500 km", "500 km ago".
 * Phrased to survive a "Due " prefix, since it is read both on its own (the rail's
 * runway) and as the tail of a sentence (getPrimaryDue, getDueSignals).
 *
 * Null when there is a target but no reading to measure it against: a deadline nobody can
 * count down to is not one worth printing.
 */
export function formatOdometerDue(dueOdometer: Todo["dueOdometer"]): string | null {
  if (!dueOdometer?.value || dueOdometer.remaining === null) return null;

  const { overdue, remaining, unit } = dueOdometer;
  if (!overdue) return `in ${remaining.toLocaleString()} ${unit}`;
  // The server flags "overdue" the moment the reading reaches the target, so an exactly
  // reached target has no distance left to name.
  if (remaining === 0) return "now";

  return `${Math.abs(remaining).toLocaleString()} ${unit} ago`;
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
  const dueSignals = computed(() => getDueSignals(todo));

  return { isOverdue, dueDateAgo, odometerText, primaryDue, dueSignals };
};
