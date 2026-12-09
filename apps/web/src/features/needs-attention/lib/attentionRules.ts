import type { Todo } from "@repo/validation";
import { formatDate } from "@/lib/utils/date.ts";
import { daysUntilDue } from "@/features/todos/todoDueBuckets.ts";
import type { AttentionItem, AttentionSeverity, AttentionWindows, DisplayLimits } from "./attentionItem.ts";

const SEVERITY_RANK: Record<AttentionSeverity, number> = { overdue: 0, soon: 1, upcoming: 2 };

type Signal = Pick<AttentionItem, "severity" | "icon" | "detail" | "daysUntilDue" | "distanceUntilDue">;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function dateSignal(todo: Todo, windowDays: number, now: number): Signal | null {
  const days = daysUntilDue(todo, now);
  if (days === null) return null;

  const base = { icon: "calendar", daysUntilDue: days, distanceUntilDue: null } as const;

  if (todo.dueDate!.overdue) {
    const past = Math.max(0, -days);
    return { ...base, severity: "overdue", detail: past === 0 ? "Due today" : `${plural(past, "day")} overdue` };
  }

  const detail =
    days <= 0
      ? "Due today"
      : days === 1
        ? "Due tomorrow"
        : days <= 30
          ? `in ${days} days`
          : formatDate(todo.dueDate!.date);
  return { ...base, severity: days <= windowDays ? "soon" : "upcoming", detail };
}

/**
 * Runway is measured against the vehicle's reading in display units rather than the
 * server's `remaining`, which is always km and so wrong on a vehicle logged in miles.
 *
 * Without a usage rate a distance cannot become a day count, so the window is a distance
 * too. Estimating a rate from refill history would only need to change this function.
 */
function odometerSignal(todo: Todo, vehicleOdometer: number | null, windowDistance: number): Signal | null {
  const due = todo.dueOdometer;
  if (!due || due.value === null) return null;

  const runway = vehicleOdometer === null ? null : Math.round(due.value - vehicleOdometer);
  const base = { icon: "odoDistance", daysUntilDue: Number.POSITIVE_INFINITY, distanceUntilDue: runway } as const;

  if (due.overdue) {
    const detail = runway ? `${Math.abs(runway).toLocaleString()} ${due.unit} past due` : "Due now";
    return { ...base, severity: "overdue", detail };
  }
  if (runway === null) return null;

  return {
    ...base,
    severity: runway <= windowDistance ? "soon" : "upcoming",
    detail: `in ${runway.toLocaleString()} ${due.unit}`,
  };
}

/**
 * A todo's place on the card, or null when it has no deadline: undated work is backlog
 * and belongs on the To-dos page, not here. A todo with both deadlines is shown by the
 * more urgent one; on a tie the date wins, since it is the one that sorts precisely.
 */
export function todoAttentionItem(
  todo: Todo,
  vehicle: { name: string; odometer: number | null },
  windows: AttentionWindows,
  now: number = Date.now(),
): AttentionItem | null {
  const byDate = dateSignal(todo, windows.days, now);
  const byOdometer = odometerSignal(todo, vehicle.odometer, windows.distance);

  const signal =
    byDate && byOdometer
      ? SEVERITY_RANK[byOdometer.severity] < SEVERITY_RANK[byDate.severity]
        ? byOdometer
        : byDate
      : (byDate ?? byOdometer);
  if (!signal) return null;

  return {
    ...signal,
    id: `todo:${todo.id}`,
    source: "todo",
    recordId: todo.id,
    vehicleId: todo.vehicleId,
    vehicleName: vehicle.name,
    title: todo.title,
    to: { name: "to-dos", params: { vehicleId: todo.vehicleId } },
  };
}

/** Severity first, then soonest date (most overdue first), then shortest runway. */
export function rankAttentionItems(items: AttentionItem[]): AttentionItem[] {
  return [...items].sort((a, b) => {
    const bySeverity = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
    if (bySeverity !== 0) return bySeverity;

    if (a.daysUntilDue !== b.daysUntilDue) {
      // Infinity − Infinity is NaN, so compare rather than subtract.
      return a.daysUntilDue < b.daysUntilDue ? -1 : 1;
    }
    return (a.distanceUntilDue ?? Number.POSITIVE_INFINITY) - (b.distanceUntilDue ?? Number.POSITIVE_INFINITY);
  });
}

/**
 * Cuts a ranked list down to what the card shows. "Coming up" is a quiet filler, not a
 * second list: it only takes the slots the attention rows leave free, so a busy garage
 * never has its urgent rows pushed down by distant ones.
 */
export function splitForDisplay(ranked: AttentionItem[], limits: DisplayLimits) {
  const needing = ranked.filter((item) => item.severity !== "upcoming");
  const upcoming = ranked.filter((item) => item.severity === "upcoming");

  const attention = needing.slice(0, limits.attention);
  const comingUpSlots = Math.max(0, Math.min(limits.comingUp, limits.attention - attention.length));

  return {
    attention,
    comingUp: upcoming.slice(0, comingUpSlots),
    attentionTotal: needing.length,
    hiddenCount: needing.length - attention.length,
  };
}
