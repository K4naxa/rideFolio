import { computed, reactive, ref } from "vue";
import type { Todo } from "@repo/validation";
import {
  compareTodoUrgency,
  getTodoDueBucket,
  remainingDistance,
  TODO_DUE_BUCKETS,
  type TodoDueBucket,
} from "@/features/todos/todoDueBuckets.ts";

export type TodoSort = "due" | "dueOdometer" | "newest" | "oldest" | "alphabetical";

export const TODO_DUE_FILTERS: readonly { value: TodoDueBucket; label: string }[] = [
  { value: "overdue", label: "Overdue" },
  { value: "soon", label: "Due soon" },
  { value: "later", label: "Due later" },
  { value: "none", label: "No due date" },
];

export const TODO_SORTS: readonly { value: TodoSort; label: string }[] = [
  { value: "due", label: "Due date" },
  { value: "dueOdometer", label: "Due odometer" },
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "alphabetical", label: "Alphabetical" },
];

const createdAt = (todo: Todo) => new Date(todo.createdData.date).getTime();

/** Anything without the deadline being sorted on sinks to the bottom rather than to the top. */
const nullsLast = (a: number | null, b: number | null) => {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return a - b;
};

const COMPARATORS: Record<TodoSort, (a: Todo, b: Todo) => number> = {
  // "Due date" is urgency, not raw date: overdue first, undated last — the order the
  // server already returns, so the default sort changes nothing until the user asks.
  due: (a, b) => compareTodoUrgency(a, b),
  dueOdometer: (a, b) => nullsLast(remainingDistance(a), remainingDistance(b)),
  newest: (a, b) => createdAt(b) - createdAt(a),
  oldest: (a, b) => createdAt(a) - createdAt(b),
  alphabetical: (a, b) => a.title.localeCompare(b.title),
};

/**
 * The due filters and the sort for one todo page, as a single object.
 *
 * It is one object rather than a handful of refs because three places have to agree on
 * it: the desktop rail, the mobile filter drawer, and the list itself. The page owns it
 * and hands the same instance to all three — that is the whole reason the rail's chips
 * and the drawer's chips are never out of step.
 *
 * Consumers take it as a prop and mutate it only through the methods below, so no child
 * ever assigns to a prop.
 */
export function useTodoFilters() {
  const due = ref<TodoDueBucket[]>([]);
  const sort = ref<TodoSort>("due");

  function toggleDue(bucket: TodoDueBucket) {
    due.value = due.value.includes(bucket)
      ? due.value.filter((value) => value !== bucket)
      : [...due.value, bucket];
  }

  function setSort(value: TodoSort) {
    sort.value = value;
  }

  function clear() {
    due.value = [];
    sort.value = "due";
  }

  /** Selected buckets are OR-ed: overdue plus no-due-date means either, never both. */
  function filter(todos: Todo[]): Todo[] {
    if (due.value.length === 0 || due.value.length === TODO_DUE_BUCKETS.length) return todos;
    return todos.filter((todo) => due.value.includes(getTodoDueBucket(todo)));
  }

  function order(todos: Todo[]): Todo[] {
    return [...todos].sort(COMPARATORS[sort.value]);
  }

  function apply(todos: Todo[]): Todo[] {
    return order(filter(todos));
  }

  return reactive({
    due,
    sort,
    toggleDue,
    setSort,
    clear,
    apply,
    order,
    isActive: (bucket: TodoDueBucket) => due.value.includes(bucket),
    /** Whether the list is currently narrowed — the badge count and the empty state. */
    isFiltered: computed(() => due.value.length > 0),
    activeCount: computed(() => due.value.length),
  });
}

export type TodoFilters = ReturnType<typeof useTodoFilters>;
