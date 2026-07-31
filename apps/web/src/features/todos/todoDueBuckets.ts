import type { Todo } from "@repo/validation";

/**
 * A todo has no priority field — how close its deadline is *is* its priority. These are
 * the two windows that turn a deadline into one of four buckets, and they are the numbers
 * the rail's breakdown and the filters both read, so the two can never disagree.
 *
 * Bucketing and ordering only: the wording of a deadline lives in useTodoDueFormatting.
 *
 * The distance window is deliberately unit-agnostic: 2 000 is a service interval's worth
 * of km, and on a vehicle logged in miles or hours it is simply a more generous window.
 * Nothing here converts units, so nothing here can disagree with what the row prints.
 */
export const DUE_SOON_DAYS = 30;
export const DUE_SOON_DISTANCE = 2_000;

const DAY_MS = 24 * 60 * 60 * 1000;

export type TodoDueBucket = "overdue" | "soon" | "later" | "none";

export type TodoDueSummary = Record<TodoDueBucket, number> & { total: number };

/** Ordered urgency-first, which is also the order the breakdown lists them in. */
export const TODO_DUE_BUCKETS = ["overdue", "soon", "later", "none"] as const;

const BUCKET_RANK: Record<TodoDueBucket, number> = { overdue: 0, soon: 1, later: 2, none: 3 };

/**
 * An odometer deadline only means something once we know how far the vehicle has come:
 * without `remaining` there is a target but no runway, so it cannot be ranked or counted.
 */
type OdometerDue = NonNullable<Todo["dueOdometer"]> & { value: number; remaining: number };

function odometerDue(todo: Todo): OdometerDue | null {
  const due = todo.dueOdometer;
  if (!due || due.value === null || due.remaining === null) return null;
  return due as OdometerDue;
}

/** Distance left before the odometer deadline; negative once it has passed. */
export function remainingDistance(todo: Todo): number | null {
  return odometerDue(todo)?.remaining ?? null;
}

/** Whole days until the calendar deadline; negative once it has passed. */
export function daysUntilDue(todo: Todo, now: number = Date.now()): number | null {
  if (!todo.dueDate) return null;
  return Math.ceil((new Date(todo.dueDate.date).getTime() - now) / DAY_MS);
}

/**
 * Which bucket a todo falls in. A todo carrying both deadlines takes the more urgent of
 * the two — being overdue on either is being overdue, and either window makes it "soon".
 */
export function getTodoDueBucket(todo: Todo, now: number = Date.now()): TodoDueBucket {
  const odometer = odometerDue(todo);
  if (!todo.dueDate && !odometer) return "none";

  if (todo.dueDate?.overdue || odometer?.overdue) return "overdue";

  const days = daysUntilDue(todo, now);
  const soon =
    (days !== null && days <= DUE_SOON_DAYS) ||
    (odometer !== null && odometer.remaining <= DUE_SOON_DISTANCE);

  return soon ? "soon" : "later";
}

export function summarizeTodoDue(todos: Todo[], now: number = Date.now()): TodoDueSummary {
  const summary: TodoDueSummary = { overdue: 0, soon: 0, later: 0, none: 0, total: todos.length };
  for (const todo of todos) summary[getTodoDueBucket(todo, now)] += 1;
  return summary;
}

/**
 * "Which of these two needs me first" — the ordering behind the default sort.
 *
 * A date and a distance are not comparable without a usage rate (see getPrimaryDue), so
 * this never tries: it ranks by bucket, then compares dates against dates and distances
 * against distances, with distance-only todos sitting behind dated ones inside a bucket.
 */
export function compareTodoUrgency(a: Todo, b: Todo, now: number = Date.now()): number {
  const byBucket = BUCKET_RANK[getTodoDueBucket(a, now)] - BUCKET_RANK[getTodoDueBucket(b, now)];
  if (byBucket !== 0) return byBucket;

  const aDays = daysUntilDue(a, now);
  const bDays = daysUntilDue(b, now);
  if (aDays !== null && bDays !== null) return aDays - bDays;
  if (aDays !== null) return -1;
  if (bDays !== null) return 1;

  const aLeft = remainingDistance(a);
  const bLeft = remainingDistance(b);
  if (aLeft !== null && bLeft !== null) return aLeft - bLeft;
  return 0;
}
