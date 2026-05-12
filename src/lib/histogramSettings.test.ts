import { describe, expect, it } from "vitest";
import { MIN_LINEAR_HISTOGRAM_BIN_WIDTH, normalizeHistogramBinWidth } from "./histogramSettings";

describe("histogram settings", () => {
  it("floors linear bin width to avoid excessive bin counts", () => {
    expect(normalizeHistogramBinWidth(1, false)).toBe(MIN_LINEAR_HISTOGRAM_BIN_WIDTH);
  });

  it("keeps valid log-scale bin input above one", () => {
    expect(normalizeHistogramBinWidth(2, true)).toBe(2);
    expect(normalizeHistogramBinWidth(1, true)).toBeNull();
  });
});
