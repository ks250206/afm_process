import { describe, expect, it } from "vitest";
import { normalizeHistogramBinWidth } from "./histogramSettings";

describe("histogram settings", () => {
  it("allows small positive linear bin widths", () => {
    expect(normalizeHistogramBinWidth(1, false)).toBe(1);
    expect(normalizeHistogramBinWidth(0, false)).toBeNull();
  });

  it("keeps valid log-scale bin input above one", () => {
    expect(normalizeHistogramBinWidth(2, true)).toBe(2);
    expect(normalizeHistogramBinWidth(1, true)).toBeNull();
  });
});
