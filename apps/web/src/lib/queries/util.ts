import { type MaybeRef, unref } from "vue";

/**
 * Used in handling maybe refs in queries, returns the unrefereed value or 'empty' if the value is undefined
 * @param data
 */
export function handleEmpty(data: MaybeRef<string | undefined>): string {
  const value = unref(data);
  return value ? value : "empty";
}
