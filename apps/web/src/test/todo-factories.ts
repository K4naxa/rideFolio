import type { Todo, TodoDueDate, TodoDueOdometer } from "@repo/validation";

/**
 * A todo with every field populated to something harmless, so a test only has to
 * name the one or two fields it is actually about.
 *
 * Defaults chosen so the common case is boring: not completed, no deadline of
 * either kind (rows render at most one due signal — see getPrimaryDue), and a
 * description, since that is what gates the disclosure on an open row.
 */
export function buildTodo(values?: Partial<Todo>): Todo {
  return {
    id: values?.id ?? crypto.randomUUID(),
    title: values?.title ?? "todo title",
    description: values?.description !== undefined ? values.description : "test description",
    dueDate: values?.dueDate ?? null,
    dueOdometer: values?.dueOdometer ?? null,
    vehicleId: values?.vehicleId ?? crypto.randomUUID(),
    isCompleted: values?.isCompleted ?? false,
    completedData: values?.completedData ?? null,
    createdData: values?.createdData ?? {
      date: new Date("2026-01-01T10:00:00Z"),
      user: { name: "test user", id: crypto.randomUUID(), image: null },
    },
  };
}

/** A completed todo, with the "done" date the completed row prints. */
export function buildCompletedTodo(values?: Partial<Todo>): Todo {
  return buildTodo({
    isCompleted: true,
    completedData: {
      date: new Date("2026-02-20T10:00:00Z"),
      odometer: { value: 12_345, unit: "km" },
      user: { name: "test user", id: crypto.randomUUID(), image: null },
    },
    ...values,
  });
}

export function buildDueDate(values?: Partial<TodoDueDate>): TodoDueDate {
  return {
    date: values?.date ?? new Date("2026-03-15T10:00:00Z"),
    overdue: values?.overdue ?? false,
  };
}

export function buildDueOdometer(values?: Partial<TodoDueOdometer>): TodoDueOdometer {
  return {
    value: values?.value ?? 20_000,
    unit: values?.unit ?? "km",
    remaining: values?.remaining !== undefined ? values.remaining : 500,
    overdue: values?.overdue ?? false,
  };
}
