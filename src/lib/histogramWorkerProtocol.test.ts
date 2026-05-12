import { describe, expect, it } from "vitest";
import { matrixToFloat64Array } from "./histogramWorkerProtocol";

describe("histogram worker protocol", () => {
  it("flattens matrices into transferable Float64Array payloads", () => {
    const values = matrixToFloat64Array([
      [1, 2],
      [3, 4],
    ]);

    expect(values).toBeInstanceOf(Float64Array);
    expect(Array.from(values)).toEqual([1, 2, 3, 4]);
  });

  it("pads ragged matrix rows with NaN", () => {
    const values = matrixToFloat64Array([[1, 2], [3]]);

    expect(Array.from(values).slice(0, 3)).toEqual([1, 2, 3]);
    expect(Number.isNaN(values[3])).toBe(true);
  });
});
