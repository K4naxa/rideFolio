import { describe, expect, it } from "vitest";
import { nextTick, ref } from "vue";
import { useChartScrub } from "./useChartScrub";

const key = (name: string) => ({ key: name, preventDefault: () => {} });

function pointer(pointerType: string, clientX: number, left = 100) {
  return {
    pointerType,
    pointerId: 1,
    clientX,
    currentTarget: { getBoundingClientRect: () => ({ left }), setPointerCapture: () => {} } as unknown as EventTarget,
  };
}

// 10px per index, so clientX 100 + 35 lands on index 3.
const setup = (n = 5) => {
  const count = ref(n);
  return { count, ...useChartScrub(count, (x) => Math.floor(x / 10)) };
};

describe("useChartScrub", () => {
  it("starts arrow navigation from the latest item and clamps at both ends", () => {
    const { selected, handlers } = setup();

    handlers.keydown(key("ArrowLeft"));
    expect(selected.value).toBe(4);

    handlers.keydown(key("ArrowRight"));
    expect(selected.value).toBe(4);

    handlers.keydown(key("Home"));
    handlers.keydown(key("ArrowLeft"));
    expect(selected.value).toBe(0);
  });

  it("clears on Escape", () => {
    const { selected, handlers } = setup();
    handlers.keydown(key("End"));
    handlers.keydown(key("Escape"));
    expect(selected.value).toBeNull();
  });

  it("maps the pointer offset inside the chart to an index, clamped to the data", () => {
    const { selected, handlers } = setup();

    handlers.pointermove(pointer("mouse", 135));
    expect(selected.value).toBe(3);

    handlers.pointermove(pointer("mouse", 900));
    expect(selected.value).toBe(4);

    handlers.pointerleave();
    expect(selected.value).toBeNull();
  });

  it("only follows touch while pressed, and clears on lift", () => {
    const { selected, handlers } = setup();

    handlers.pointermove(pointer("touch", 115));
    expect(selected.value).toBeNull();

    handlers.pointerdown(pointer("touch", 115));
    handlers.pointermove(pointer("touch", 125));
    expect(selected.value).toBe(2);

    handlers.pointerup(pointer("touch", 125));
    expect(selected.value).toBeNull();
  });

  it("resets when the data changes length", async () => {
    const { count, selected, handlers } = setup();
    handlers.keydown(key("End"));

    count.value = 3;
    await nextTick();

    expect(selected.value).toBeNull();
  });

  it("ignores input with no data", () => {
    const { selected, handlers } = setup(0);
    handlers.keydown(key("ArrowLeft"));
    handlers.pointermove(pointer("mouse", 120));
    expect(selected.value).toBeNull();
  });
});
