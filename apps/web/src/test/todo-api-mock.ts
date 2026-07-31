import { vi } from "vitest";
import type { CompletedTodoQuery, Todo } from "@repo/validation";
import { api } from "@/lib/api.ts";

/**
 * Stubs the axios GET layer that `fetchApi` sits on, so the REAL query
 * composables resolve our data instead of being mocked away.
 *
 * `/todos/completed` is server-filtered, so this honours the `range` param the
 * way the API does: `recent` returns the preview window, `all` the full history.
 * `total` always counts the full history — that is what the "Show all" button
 * reads, and it must not shrink with the preview.
 *
 * Browser-project (`.spec.ts`) only: it reaches for the axios client.
 */
export function mockTodoApi({
  active = [],
  completedRecent = [],
  completedAll,
}: {
  active?: Todo[];
  completedRecent?: Todo[];
  completedAll?: Todo[];
} = {}) {
  const history = completedAll ?? completedRecent;

  return vi
    .spyOn(api, "get")
    .mockImplementation((url: string, config?: { params?: CompletedTodoQuery }) => {
      if (url === "/todos/active") return Promise.resolve({ data: active });
      if (url === "/todos/completed") {
        const items = config?.params?.range === "all" ? history : completedRecent;
        return Promise.resolve({ data: { items, total: history.length } });
      }
      return Promise.resolve({ data: [] });
    });
}
