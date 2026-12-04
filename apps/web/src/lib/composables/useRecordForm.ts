import { ref, watch } from "vue";
import { computed, reactive, toValue, type ComputedRef, type MaybeRefOrGetter, type Ref } from "vue";
import { keepDraftOnRelaunch, takeRelaunchDraft } from "@/lib/relaunch/relaunch";

export interface useRecordFormOptions<TRecord, TState extends object> {
  // Drives the form: Absent -> creating new
  id: MaybeRefOrGetter<string | undefined>;
  // The resolved record, how ever the caller obtained it.
  record: Ref<TRecord | undefined>;
  // Fresh defaults for a blank form. Called once per id
  defaults: () => TState;
  // Maps a loaded record onto the form state.
  toFormState: (record: TRecord) => TState;
}

export interface useRecordFormResult<TState extends object> {
  formState: TState;
  // Derived from the id prop
  isNew: ComputedRef<boolean>;
  // True once formState differs from the defaults or the hydrated record
  isDirty: ComputedRef<boolean>;
  // Takes the current formState as the new clean baseline, e.g. after a save.
  // Pass the state that was sent instead when the form stays open while it
  // saves, so whatever was typed in the meantime still counts as unsaved.
  markClean: (state?: TState) => void;
}

export function useRecordForm<TRecord, TState extends object>(
  options: useRecordFormOptions<TRecord, TState>,
): useRecordFormResult<TState> {
  const formState = reactive(options.defaults()) as TState;
  const isNew = computed(() => !toValue(options.id));

  // Compared by value, so reverting an edit makes the form clean again.
  // JSON covers what form state holds (primitives, Dates, arrays of parts).
  const normalizeEmptyStrings = (value: unknown): unknown => {
    if (value === "") return undefined;
    if (Array.isArray(value)) return value.map(normalizeEmptyStrings);
    if (value && typeof value === "object" && !(value instanceof Date)) {
      return Object.fromEntries(
        Object.entries(value).map(([key, fieldValue]) => [key, normalizeEmptyStrings(fieldValue)]),
      );
    }
    return value;
  };

  const snapshot = (state: TState = formState) => JSON.stringify(normalizeEmptyStrings(state)) ?? "";
  const baseline = ref(snapshot());
  const isDirty = computed(() => snapshot() !== baseline.value);
  const markClean = (state?: TState) => {
    baseline.value = state ? snapshot(state) : snapshot();
  };

  // An update relaunch reloads the page. Unsaved edits are saved for this URL just
  // before, and laid back over the defaults, or over the record once it has loaded.
  // Dates come back from JSON as strings, so a field that holds a Date gets one again.
  let draft = takeRelaunchDraft();
  keepDraftOnRelaunch(() => (isDirty.value ? formState : undefined));
  const applyDraft = () => {
    if (!draft) return;
    const state = formState as Record<string, unknown>;
    for (const [key, value] of Object.entries(draft)) {
      state[key] = state[key] instanceof Date && typeof value === "string" ? new Date(value) : value;
    }
    draft = undefined;
  };

  // The id we've already hydrated formState from. A background refetch
  // (window refocus, cache invalidation after this form's own mutation)
  // changes `record`'s identity without changing `id` — that must NOT
  // re-run the patch and stomp whatever the user is mid-typing.
  const hydratedFor = ref<string | undefined>(undefined);

  watch(
    () => [toValue(options.id), options.record.value] as const,
    ([id, record], previous) => {
      // A new form that gets an id has just created that record and stays
      // open under its edit URL. It already holds the record, so loading it
      // in again would only overwrite what was typed since.
      if (id && previous && !previous[0]) {
        hydratedFor.value = id;
        return;
      }

      if (!id || !record) {
        hydratedFor.value = undefined;
        return;
      }

      if (hydratedFor.value === id) {
        return;
      }

      Object.assign(formState, options.toFormState(record));
      markClean();
      hydratedFor.value = id;
      applyDraft();
    },
    { immediate: true },
  );
  if (!toValue(options.id)) applyDraft();

  return { formState, isNew, isDirty, markClean };
}
