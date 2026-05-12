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

  it("uses the input value as a log-scale bin distance source", () => {
    const histogram = createHistogramData([[1, 10, 100]], [[10, 100, 1000]], 10, true);

    expect(histogram.series.map((bin) => [bin.binStart, bin.binEnd])).toEqual([
      [1, 10],
      [10, 100],
      [100, 1000],
    ]);
  });
});
