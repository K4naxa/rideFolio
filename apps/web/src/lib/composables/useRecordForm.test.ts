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

  test("keeps its own state when a new form gets the id of the record it created", async () => {
    const id = ref<string | undefined>(undefined);
    const record = ref<TestRecord | undefined>(undefined);
    const { formState, isNew } = setup(id, record);

    formState.title = "Typed after create";
    id.value = "r1";
    await nextTick();
    record.value = { id: "r1", title: "As created" };
    await nextTick();

    expect(isNew.value).toBe(false);
    expect(formState.title).toBe("Typed after create");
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

  describe("isDirty", () => {
    test("is clean on a fresh form from defaults", () => {
      const { isDirty } = setup(ref(undefined), ref(undefined));

      expect(isDirty.value).toBe(false);
    });

    test("is clean right after hydration, even when the record arrives late", async () => {
      const record = ref<TestRecord | undefined>(undefined);
      const { isDirty } = setup(ref("r1"), record);

      record.value = { id: "r1", title: "From server" };
      await nextTick();

      expect(isDirty.value).toBe(false);
    });

    test("turns dirty on an edit and clean again when the edit is reverted", () => {
      const { formState, isDirty } = setup(ref("r1"), ref({ id: "r1", title: "Original" }));

      formState.title = "Changed";
      expect(isDirty.value).toBe(true);

      formState.title = "Original";
      expect(isDirty.value).toBe(false);
    });

    test("markClean takes the current state as the new baseline", () => {
      const { formState, isDirty, markClean } = setup(ref(undefined), ref(undefined));

      formState.title = "Saved";
      markClean();
      expect(isDirty.value).toBe(false);

      formState.title = "Edited after save";
      expect(isDirty.value).toBe(true);
    });

    test("markClean with a given state takes that as the baseline", () => {
      const { formState, isDirty, markClean } = setup(ref(undefined), ref(undefined));

      formState.title = "Sent";
      const sent = { ...formState };
      formState.title = "Sent, then typed more";
      markClean(sent);
      expect(isDirty.value).toBe(true);

      formState.title = "Sent";
      expect(isDirty.value).toBe(false);
    });

    test("stays dirty when a refetch hands back the same record", async () => {
      const record = ref<TestRecord | undefined>({ id: "r1", title: "From server" });
      const { formState, isDirty } = setup(ref("r1"), record);

      formState.title = "User is typing";
      record.value = { id: "r1", title: "From server" };
      await nextTick();

      expect(isDirty.value).toBe(true);
    });

    test("tracks nested arrays and Dates by value", () => {
      const form = useRecordForm<TestRecord, { date: Date; parts: { name: string }[] }>({
        id: ref(undefined),
        record: ref(undefined),
        defaults: () => ({ date: new Date("2026-01-01T00:00:00Z"), parts: [] }),
        toFormState: () => ({ date: new Date(), parts: [] }),
      });

      form.formState.parts.push({ name: "Oil filter" });
      expect(form.isDirty.value).toBe(true);
      form.formState.parts.pop();
      expect(form.isDirty.value).toBe(false);

      form.formState.date = new Date("2026-01-01T00:00:00Z");
      expect(form.isDirty.value).toBe(false);
      form.formState.date = new Date("2026-02-01T00:00:00Z");
      expect(form.isDirty.value).toBe(true);
    });
  });
});
