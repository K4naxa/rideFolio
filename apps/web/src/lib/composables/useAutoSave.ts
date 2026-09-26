// lib/composables/useAutoSave.ts
import { computed, onBeforeUnmount, ref, shallowRef, toValue, type MaybeRefOrGetter } from "vue";
import { useEventListener, watchDebounced } from "@vueuse/core";

export const AUTO_SAVE_DEBOUNCE = 1500;
export const AUTO_SAVE_MAX_WAIT = 8000;
export const AUTO_SAVE_STATUS = {
  Idle: "idle",
  Pending: "pending",
  Blocked: "blocked",
  Saving: "saving",
  Saved: "saved",
  Error: "error",
} as const;

export type AutoSaveStatus = (typeof AUTO_SAVE_STATUS)[keyof typeof AUTO_SAVE_STATUS];

interface UseAutoSaveOptions<T> {
  /** Plain, normalized snapshot of what would be saved. */
  source: MaybeRefOrGetter<T>;
  /** Last snapshot the server confirmed. `undefined` = not ready, nothing saves. */
  baseline: MaybeRefOrGetter<T | undefined>;
  save: (snapshot: T) => Promise<void>;
  canSave?: (snapshot: T) => boolean;
  isEqual?: (a: T, b: T) => boolean;
  debounce?: number;
  maxWait?: number;
}

export function useAutoSave<T extends object>(options: UseAutoSaveOptions<T>) {
  const {
    source,
    baseline,
    save,
    canSave = () => true,
    isEqual = shallowEqual,
    debounce = AUTO_SAVE_DEBOUNCE,
    maxWait = AUTO_SAVE_MAX_WAIT,
  } = options;

  const isSaving = ref(false);
  const error = shallowRef<unknown>(null);

  const lastSavedAt = shallowRef<Date | null>(null);
  const canSaveNow = computed(() => canSave(toValue(source)));

  const isDirty = computed(() => {
    const base = toValue(baseline);
    return base !== undefined && !isEqual(toValue(source), base);
  });

  const status = computed<AutoSaveStatus>(() => {
    if (isSaving.value) return AUTO_SAVE_STATUS.Saving;
    if (error.value) return AUTO_SAVE_STATUS.Error;
    if (isDirty.value) return canSaveNow.value ? AUTO_SAVE_STATUS.Pending : AUTO_SAVE_STATUS.Blocked;
    return lastSavedAt.value ? AUTO_SAVE_STATUS.Saved : AUTO_SAVE_STATUS.Idle;
  });

  let queue: Promise<void> = Promise.resolve();

  async function saveIfChanged(snapshot: T) {
    const base = toValue(baseline);
    if (base === undefined || isEqual(snapshot, base) || !canSave(snapshot)) return;

    isSaving.value = true;
    error.value = null;
    try {
      await save(snapshot);
      lastSavedAt.value = new Date();
    } catch (e) {
      error.value = e; // next edit retries
    } finally {
      isSaving.value = false;
    }
  }

  /** Snapshot now, save in order. Safe to call during unmount. */
  function flush(): Promise<void> {
    const snapshot = toValue(source);
    queue = queue.then(() => saveIfChanged(snapshot));
    return queue;
  }

  watchDebounced(
    () => toValue(source),
    () => void flush(),
    { debounce, maxWait },
  );

  onBeforeUnmount(() => void flush());
  // The one that matters for the iOS PWA: backgrounding the app.
  useEventListener(document, "visibilitychange", () => {
    if (document.visibilityState === "hidden") void flush();
  });
  // Desktop tab close / reload. iOS ignores this prompt.
  useEventListener(window, "beforeunload", (event: BeforeUnloadEvent) => {
    if (isDirty.value || isSaving.value) event.preventDefault();
  });

  return { status, isDirty, isSaving, error, lastSavedAt, flush };
}

function shallowEqual<T extends object>(a: T, b: T): boolean {
  const ka = Object.keys(a) as (keyof T)[];
  return ka.length === Object.keys(b).length && ka.every((k) => Object.is(a[k], b[k]));
}
