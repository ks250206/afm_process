import { describe, expect, it } from "vitest";
import type { HistogramData } from "./histogram";
import { serializeHistogramCsv } from "./histogramExport";

describe("histogram export", () => {
  it("serializes histogram bins to csv", () => {
    const histogram: HistogramData = {
      beforeMaxCount: 2,
      afterMaxCount: 3,
      series: [
        {
          binStart: 1,
          binEnd: 2,
          before: 2,
          beforeCumulative: 50,
          after: 1,
          afterCumulative: 25,
        },
        {
          binStart: 2,
          binEnd: 3,
          before: 2,
          beforeCumulative: 100,
          after: 3,
          afterCumulative: 100,
        },
      ],
    };

    expect(serializeHistogramCsv(histogram)).toBe(
      [
        "bin_start,bin_end,before_count,before_cumulative_percent,after_count,after_cumulative_percent",
        "1,2,2,50,1,25",
        "2,3,2,100,3,100",
        "",
      ].join("\n"),
    );
  });
});
