import { QueryClient } from "@tanstack/vue-query";
import type { CompletedTodos, Todo } from "@repo/validation";
import { queryKeys } from "@/lib/queries/queryKeys.ts";

export function findTodoInCache(client: QueryClient, todoId: string | undefined): Todo | undefined {
  if (!todoId) return undefined;

  const openTodos = client.getQueryData<Todo[]>(queryKeys.todos.active) ?? [];
  // `completedPrefix` spans every filtered variant, so it only resolves through a filter.
  const completedTodos = client
    .getQueriesData<CompletedTodos>({ queryKey: queryKeys.todos.completedPrefix })
    .flatMap(([, completed]) => completed?.items ?? []);

  const allTodos = [...openTodos, ...completedTodos];

  return allTodos.find((todo) => todo.id === todoId);
}

/**
 * Patches one todo wherever it currently sits, without moving it between lists — which list
 * shows it is derived from `isCompleted` by the query composables. Scoping every write to a
 * single row is what lets overlapping toggles fail independently: nothing here can undo a
 * different todo's optimistic state the way restoring a whole-list snapshot would.
 */
export function patchTodoInCache(client: QueryClient, todoId: string, patch: Partial<Todo>): void {
  // Returning the original array when nothing matched keeps TanStack from notifying observers.
  const applyToList = (todos: Todo[]): Todo[] => {
    let matched = false;
    const next = todos.map((todo) => {
      if (todo.id !== todoId) return todo;
      matched = true;
      return { ...todo, ...patch };
    });
    return matched ? next : todos;
  };

  client.setQueryData<Todo[]>(queryKeys.todos.active, (old) => old && applyToList(old));

  client.setQueriesData<CompletedTodos>(
    { queryKey: queryKeys.todos.completedPrefix },
    (old) => old && { ...old, items: applyToList(old.items) },
  );

  // Only patch the detail entry if it is already cached — writing one here would create a
  // phantom that nothing reads and the rollback can't clear.
  if (client.getQueryData<Todo>(queryKeys.todos.byId(todoId))) {
    client.setQueryData<Todo>(queryKeys.todos.byId(todoId), (old) => old && { ...old, ...patch });
  }
}
