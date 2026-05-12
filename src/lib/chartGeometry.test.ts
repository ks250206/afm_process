import { describe, expect, it } from "vitest";
import { createCountAxis, createXAxisTicks } from "./chartGeometry";

describe("chart geometry", () => {
  it("creates nice linear x-axis ticks", () => {
    expect(createXAxisTicks(4e7, 1.84e10, false)).toEqual([5e9, 1e10, 1.5e10]);
  });

  it("creates decade ticks for log x-axis", () => {
    expect(createXAxisTicks(4e-6, 2.2e2, true)).toEqual([1e-5, 1e-4, 1e-3, 1e-2, 1e-1, 1, 10, 100]);
  });

  it("creates nice linear count ticks with rounded axis max", () => {
    expect(createCountAxis(2.8e4, false)).toEqual({
      max: 30000,
      ticks: [0, 10000, 20000, 30000],
    });
  });

  it("creates decade count ticks with rounded log axis max", () => {
    expect(createCountAxis(2.8e4, true)).toEqual({
      max: 100000,
      ticks: [1, 10, 100, 1000, 10000, 100000],
    });
  });
});
