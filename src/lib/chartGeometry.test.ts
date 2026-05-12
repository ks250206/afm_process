import { describe, expect, it } from "vitest";
import { createXAxisTicks } from "./chartGeometry";

describe("chart geometry", () => {
  it("creates nice linear x-axis ticks", () => {
    expect(createXAxisTicks(4e7, 1.84e10, false)).toEqual([5e9, 1e10, 1.5e10]);
  });

  it("creates decade ticks for log x-axis", () => {
    expect(createXAxisTicks(4e-6, 2.2e2, true)).toEqual([1e-5, 1e-4, 1e-3, 1e-2, 1e-1, 1, 10, 100]);
  });
});
