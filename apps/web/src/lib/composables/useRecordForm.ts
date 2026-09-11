import { ref, watch } from "vue";
import { computed, reactive, toValue, unref, type ComputedRef, type MaybeRefOrGetter, type Ref } from "vue";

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
}

export function useRecordForm<TRecord, TState extends object>(
  options: useRecordFormOptions<TRecord, TState>,
): useRecordFormResult<TState> {
  const formState = reactive(options.defaults()) as TState;
  const isNew = computed(() => !toValue(options.id));

  // The id we've already hydrated formState from. A background refetch
  // (window refocus, cache invalidation after this form's own mutation)
  // changes `record`'s identity without changing `id` — that must NOT
  // re-run the patch and stomp whatever the user is mid-typing.
  const hydratedFor = ref<string | undefined>(undefined);

  watch(
    () => [toValue(options.id), options.record.value] as const,
    ([id, record]) => {
      console.log("userRecordForm watch triggered with id:", id, "and record:", record);
      if (!id || !record) {
        console.log("userRecordForm: id or record is falsy, resetting formState to defaults");
        hydratedFor.value = undefined;
        return;
      }

      if (hydratedFor.value === id) {
        console.log("userRecordForm: already hydrated for this id, skipping formState update");
        return;
      }

      console.log("userRecordForm: hydrating formState for id:", id);
      Object.assign(formState, options.toFormState(record));
      hydratedFor.value = id;
    },
    { immediate: true },
  );

  return { formState, isNew };
}
