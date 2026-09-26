import { describe, expect, it } from "vitest";
import { isLabelledMonth } from "./month-labels";

const labelled = (monthsInView: number) =>
  Array.from({ length: 12 }, (_, month) => month).filter((month) => isLabelledMonth(month, monthsInView));

describe("isLabelledMonth", () => {
  it("labels every month in a 6-month view", () => {
    expect(labelled(6)).toHaveLength(12);
  });

  it("labels every other month in a 12-month view", () => {
    expect(labelled(12)).toEqual([0, 2, 4, 6, 8, 10]);
  });

  it("labels quarter starts up to two years", () => {
    expect(labelled(24)).toEqual([0, 3, 6, 9]);
  });

  it("labels only January past two years", () => {
    expect(labelled(40)).toEqual([0]);
  });
});
