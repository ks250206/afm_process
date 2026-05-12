import { describe, expect, it } from "vitest";
import {
  normalizeHistogramBinWidth,
  parseHistogramBinWidth,
  parseHistogramPointsPerDecade,
} from "./histogramSettings";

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
    expect(normalizeHistogramBinWidth(0.1)).toBe(0.1);
    expect(normalizeHistogramBinWidth(1)).toBe(1);
    expect(normalizeHistogramBinWidth(0)).toBeNull();
  });

  it("parses log-scale points per decade as positive integers only", () => {
    expect(parseHistogramPointsPerDecade("1")).toBe(1);
    expect(parseHistogramPointsPerDecade("10")).toBe(10);
    expect(parseHistogramPointsPerDecade("20")).toBe(20);
    expect(parseHistogramPointsPerDecade("0")).toBeNull();
    expect(parseHistogramPointsPerDecade("0.1")).toBeNull();
    expect(parseHistogramPointsPerDecade("1.0E+0")).toBeNull();
    expect(parseHistogramPointsPerDecade("0.5E+1")).toBeNull();
    expect(parseHistogramPointsPerDecade("abc")).toBeNull();
  });
});
