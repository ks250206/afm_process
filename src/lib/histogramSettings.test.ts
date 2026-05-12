import { describe, expect, it } from "vitest";
import { normalizeHistogramBinWidth, parseHistogramBinWidth } from "./histogramSettings";

describe("histogram settings", () => {
  it("parses decimal and scientific bin width input", () => {
    expect(parseHistogramBinWidth("0.1")).toBe(0.1);
    expect(parseHistogramBinWidth("1.0E+0")).toBe(1);
    expect(parseHistogramBinWidth("0.5E+1")).toBe(5);
    expect(parseHistogramBinWidth("  1.00e+7  ")).toBe(1e7);
  });

  it("rejects incomplete bin width input", () => {
    expect(parseHistogramBinWidth("")).toBeNull();
    expect(parseHistogramBinWidth("1e")).toBeNull();
    expect(parseHistogramBinWidth("1.0E+")).toBeNull();
  });

  it("allows small positive linear bin widths", () => {
    expect(normalizeHistogramBinWidth(0.1, false)).toBe(0.1);
    expect(normalizeHistogramBinWidth(1, false)).toBe(1);
    expect(normalizeHistogramBinWidth(0, false)).toBeNull();
  });

  it("keeps valid log-scale bin input above one", () => {
    expect(normalizeHistogramBinWidth(2, true)).toBe(2);
    expect(normalizeHistogramBinWidth(1, true)).toBeNull();
  });
});
