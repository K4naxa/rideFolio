import { describe, expect, test } from "vitest";
import { nextTick, ref, type Ref } from "vue";
import { useRecordForm } from "@/lib/composables/useRecordForm.ts";

interface TestRecord {
  id: string;
  title: string;
}

interface TestFormState {
  title: string;
}

function setup(id: Ref<string | undefined>, record: Ref<TestRecord | undefined>) {
  return useRecordForm<TestRecord, TestFormState>({
    id,
    record,
    defaults: () => ({ title: "" }),
    toFormState: (record) => ({ title: record.title }),
  });
}

describe("useRecordForm", () => {
  test("starts from defaults and reports isNew when there is no id", () => {
    const id = ref<string | undefined>(undefined);
    const record = ref<TestRecord | undefined>(undefined);

    const { formState, isNew } = setup(id, record);

    expect(formState.title).toBe("");
    expect(isNew.value).toBe(true);
  });

  // The comment in useRecordForm.ts calls this out explicitly: an edit whose
  // record is still in flight must not be mistaken for a create.
  test("isNew is keyed off id, not off whether the record has loaded yet", () => {
    const id = ref<string | undefined>("r1");
    const record = ref<TestRecord | undefined>(undefined); // still fetching

    const { formState, isNew } = setup(id, record);

    expect(isNew.value).toBe(false);
    expect(formState.title).toBe("");
  });

  test("hydrates formState once the record arrives", async () => {
    const id = ref<string | undefined>("r1");
    const record = ref<TestRecord | undefined>(undefined);

    const { formState } = setup(id, record);
    expect(formState.title).toBe("");

    record.value = { id: "r1", title: "From server" };
    await nextTick();

    expect(formState.title).toBe("From server");
  });

  test("hydrates immediately when the record is already available at setup", () => {
    const id = ref<string | undefined>("r1");
    const record = ref<TestRecord | undefined>({ id: "r1", title: "From cache" });

    const { formState } = setup(id, record);

    expect(formState.title).toBe("From cache");
  });

  // This is the guard useRecordForm exists for: a query refetch (window
  // refocus, cache invalidation after this form's own mutation) hands back a
  // new object for the same id, and that must not stomp an in-progress edit.
  test("does not re-hydrate when the record's identity changes but the id doesn't", async () => {
    const id = ref<string | undefined>("r1");
    const record = ref<TestRecord | undefined>({ id: "r1", title: "From server" });

    const { formState } = setup(id, record);
    formState.title = "User is typing";

    record.value = { id: "r1", title: "From server" }; // new object, same id, same content
    await nextTick();

    expect(formState.title).toBe("User is typing");
  });

  test("hydrates again once id moves on to a different record", async () => {
    const id = ref<string | undefined>("r1");
    const record = ref<TestRecord | undefined>({ id: "r1", title: "First" });

    const { formState } = setup(id, record);
    expect(formState.title).toBe("First");

    id.value = "r2";
    record.value = { id: "r2", title: "Second" };
    await nextTick();

    expect(formState.title).toBe("Second");
  });

  test("each call gets its own formState, even from a shared defaults factory", () => {
    const defaults = () => ({ title: "" });
    const toFormState = (record: TestRecord) => ({ title: record.title });

    const a = useRecordForm<TestRecord, TestFormState>({
      id: ref(undefined),
      record: ref(undefined),
      defaults,
      toFormState,
    });
    const b = useRecordForm<TestRecord, TestFormState>({
      id: ref(undefined),
      record: ref(undefined),
      defaults,
      toFormState,
    });

    a.formState.title = "Only A";

    expect(b.formState.title).toBe("");
  });
});
