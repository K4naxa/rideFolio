import { computed, type MaybeRefOrGetter, toValue } from "vue";
import type { Todo } from "@repo/validation";

/**
 * The one definition of what "searching todos" means. Both todo pages filter the
 * open and the completed list against the same box, so the predicate lives here
 * rather than being re-typed per view.
 */
export function matchesTodoSearch(todo: Todo, query: string): boolean {
  if (!query) return true;
  const qr = query.toLowerCase();
  return (
    Boolean(todo.title?.toLowerCase().includes(qr)) ||
    Boolean(todo.description?.toLowerCase().includes(qr))
  );
}

/**
 * The query itself stays with whoever owns the input — it is a single `ref` and
 * the toolbar around it differs per page. This only takes a source and hands
 * back a filter, so one query can narrow several lists.
 */
export function useTodoSearch(query: MaybeRefOrGetter<string>) {
  const filter = (todos: MaybeRefOrGetter<Todo[] | undefined>) =>
    computed(() =>
      (toValue(todos) ?? []).filter((todo) => matchesTodoSearch(todo, toValue(query))),
    );

  return { filter };
}
