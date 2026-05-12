import { describe, expect, it } from "vitest";
import { getMatrixRange, normalizeColorValue, resolveColorRange } from "./colorMap";

describe("color map normalization", () => {
  it("normalizes and clamps linear values with explicit range", () => {
    expect(normalizeColorValue(5, { min: 0, max: 10 }, "linear")).toBe(0.5);
    expect(normalizeColorValue(-5, { min: 0, max: 10 }, "linear")).toBe(0);
    expect(normalizeColorValue(15, { min: 0, max: 10 }, "linear")).toBe(1);
  });

  it("normalizes log values with log10 scaling", () => {
    expect(normalizeColorValue(10, { min: 1, max: 100 }, "log")).toBeCloseTo(0.5);
  });

  it("clamps non-positive log values to the lower color bound", () => {
    expect(normalizeColorValue(0, { min: 1, max: 100 }, "log")).toBe(0);
    expect(normalizeColorValue(-1, { min: 1, max: 100 }, "log")).toBe(0);
  });

  it("derives finite matrix ranges", () => {
    expect(
      getMatrixRange([
        [Number.NaN, 2],
        [3, Number.POSITIVE_INFINITY],
      ]),
    ).toEqual({ min: 2, max: 3 });
  });

  it("falls back to automatic range when explicit range is invalid", () => {
    expect(resolveColorRange([[1, 3]], { min: 5, max: 5 })).toEqual({ min: 1, max: 3 });
    expect(resolveColorRange([[1, 3]], { min: Number.NaN, max: 5 })).toEqual({ min: 1, max: 3 });
  });
});
