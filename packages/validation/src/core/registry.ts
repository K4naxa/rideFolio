/** Minimum shape every registry entry must have. */
export type RegistryEntry = { code: string };

/**
 * Wraps a code-keyed lookup table and derives its codes list and getter.
 *
 * The `const` type parameter is the point: it pins literal types without each
 * call site remembering `as const`. Forgetting it on `CONSUMPTION_UNITS` had
 * silently widened its codes to `string`, so `z.infer` on the preference
 * schema produced `value: string` while every sibling produced a literal
 * union. A registry defined through here cannot regress that way.
 */
export function defineRegistry<
  const TEntries extends Record<string, RegistryEntry>,
>(entries: TEntries) {
  type Code = keyof TEntries & string;

  return {
    entries,
    codes: Object.keys(entries) as Code[],
    values: Object.values(entries) as TEntries[Code][],
    get(code: string | undefined): TEntries[Code] | undefined {
      if (!code) return undefined;
      return entries[code as Code];
    },
  };
}
