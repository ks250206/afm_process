import { describe, expect, it } from "vitest";
import { createHistogramData } from "./histogram";

describe("createHistogramData", () => {
  it("builds before and after counts with cumulative percentages", () => {
    const histogram = createHistogramData(
      [
        [0, 1],
        [2, 3],
      ],
      [
        [1, 1],
        [3, 3],
      ],
      1,
      10,
      false,
    );

    expect(
      histogram.series.map((bin) => [bin.binStart, bin.binEnd, bin.before, bin.after]),
    ).toEqual([
      [0, 1, 1, 0],
      [1, 2, 1, 2],
      [2, 3, 2, 2],
    ]);
    expect(histogram.series.at(-1)?.beforeCumulative).toBe(100);
    expect(histogram.series.at(-1)?.afterCumulative).toBe(100);
  });

  it("exposes separate before and after max counts", () => {
    const histogram = createHistogramData([[0, 0, 1]], [[0, 1]], 0.5, 10, false);

    expect(histogram.beforeMaxCount).toBe(2);
    expect(histogram.afterMaxCount).toBe(1);
  });

  it("uses one log bin per decade when points per decade is one", () => {
    const histogram = createHistogramData([[1, 10, 100]], [[10, 100, 1000]], 1, 1, true);

    expect(histogram.series.map((bin) => [bin.binStart, bin.binEnd])).toEqual([
      [1, 10],
      [10, 100],
      [100, 1000],
    ]);
  });

  it("uses points per decade as log-scale bin density", () => {
    const histogram = createHistogramData([[1, 10]], [[100, 1000]], 1, 10, true);

    const firstDecade = histogram.series.filter((bin) => bin.binStart >= 1 && bin.binEnd <= 10);
    expect(firstDecade).toHaveLength(10);
  });
});
