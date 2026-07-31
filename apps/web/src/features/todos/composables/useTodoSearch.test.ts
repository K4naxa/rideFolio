import { describe, expect, test } from "vitest";
import { ref } from "vue";
import { buildTodo } from "@/test/todo-factories.ts";
import { matchesTodoSearch, useTodoSearch } from "./useTodoSearch.ts";

describe("matchesTodoSearch", () => {
  test("an empty query matches everything", () => {
    expect(matchesTodoSearch(buildTodo({ title: "Change oil" }), "")).toBe(true);
  });

  test("matches on the title, ignoring case", () => {
    const todo = buildTodo({ title: "Change Oil", description: null });

    expect(matchesTodoSearch(todo, "oil")).toBe(true);
    expect(matchesTodoSearch(todo, "CHANGE")).toBe(true);
  });

  test("matches on the description, ignoring case", () => {
    const todo = buildTodo({ title: "Service", description: "Synthetic 5W30" });

    expect(matchesTodoSearch(todo, "5w30")).toBe(true);
  });

  test("matches on a substring, not just a prefix", () => {
    expect(matchesTodoSearch(buildTodo({ title: "Rotate tires" }), "tate")).toBe(true);
  });

  test("returns false when neither field contains the query", () => {
    const todo = buildTodo({ title: "Change oil", description: "synthetic" });

    expect(matchesTodoSearch(todo, "brakes")).toBe(false);
  });

  test("tolerates a null description", () => {
    const todo = buildTodo({ title: "Change oil", description: null });

    expect(matchesTodoSearch(todo, "brakes")).toBe(false);
    expect(matchesTodoSearch(todo, "oil")).toBe(true);
  });
});

describe("useTodoSearch", () => {
  const oil = buildTodo({ title: "Oil change", description: "synthetic 5w30" });
  const tires = buildTodo({ title: "Rotate tires", description: "all four corners" });

  test("filters a list down to the matches", () => {
    const { filter } = useTodoSearch("oil");

    expect(filter([oil, tires]).value).toEqual([oil]);
  });

  test("returns everything while the query is empty", () => {
    const { filter } = useTodoSearch("");

    expect(filter([oil, tires]).value).toEqual([oil, tires]);
  });

  test("treats an undefined list as empty rather than throwing", () => {
    const { filter } = useTodoSearch("oil");

    expect(filter(undefined).value).toEqual([]);
  });

  test("re-filters when the query changes", () => {
    const query = ref("oil");
    const { filter } = useTodoSearch(query);
    const results = filter([oil, tires]);

    expect(results.value).toEqual([oil]);

    query.value = "corners";
    expect(results.value).toEqual([tires]);
  });

  test("re-filters when the source list changes", () => {
    const todos = ref([oil]);
    const { filter } = useTodoSearch("");
    const results = filter(todos);

    expect(results.value).toHaveLength(1);

    todos.value = [oil, tires];
    expect(results.value).toHaveLength(2);
  });

  test("one query can narrow several independent lists", () => {
    const query = ref("oil");
    const { filter } = useTodoSearch(() => query.value);

    const open = filter([oil]);
    const completed = filter([tires]);

    expect(open.value).toEqual([oil]);
    expect(completed.value).toEqual([]);
  });
});
