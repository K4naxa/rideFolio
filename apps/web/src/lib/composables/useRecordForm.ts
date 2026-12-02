import { ref, watch } from "vue";
import { computed, reactive, toValue, type ComputedRef, type MaybeRefOrGetter, type Ref } from "vue";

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
  // Takes the current formState as the new clean baseline, e.g. after a save
  markClean: () => void;
}

export function useRecordForm<TRecord, TState extends object>(
  options: useRecordFormOptions<TRecord, TState>,
): useRecordFormResult<TState> {
  const formState = reactive(options.defaults()) as TState;
  const isNew = computed(() => !toValue(options.id));

  // Compared by value, so reverting an edit makes the form clean again.
  // JSON covers what form state holds (primitives, Dates, arrays of parts).
  const snapshot = () => JSON.stringify(formState);
  const baseline = ref(snapshot());
  const isDirty = computed(() => snapshot() !== baseline.value);
  const markClean = () => {
    baseline.value = snapshot();
  };

  // The id we've already hydrated formState from. A background refetch
  // (window refocus, cache invalidation after this form's own mutation)
  // changes `record`'s identity without changing `id` — that must NOT
  // re-run the patch and stomp whatever the user is mid-typing.
  const hydratedFor = ref<string | undefined>(undefined);

  watch(
    () => [toValue(options.id), options.record.value] as const,
    ([id, record]) => {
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
    },
    { immediate: true },
  );

  return { formState, isNew, isDirty, markClean };
}
