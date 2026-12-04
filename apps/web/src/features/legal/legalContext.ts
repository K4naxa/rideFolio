import { inject, type InjectionKey } from "vue";

export type LegalDocId = "terms" | "privacy";

export interface LegalSectionMeta {
  id: string;
  title: string;
}

/**
 * Sections register themselves with the surrounding LegalPage in render order,
 * so the table of contents and the section numbers come from the content file
 * without a second list to keep in sync.
 */
export interface LegalContext {
  sections: LegalSectionMeta[];
}

export const legalContextKey: InjectionKey<LegalContext> = Symbol("legal");

export function useLegalContext() {
  const ctx = inject(legalContextKey);
  if (!ctx) throw new Error("LegalSection must be rendered inside LegalPage");
  return ctx;
}
