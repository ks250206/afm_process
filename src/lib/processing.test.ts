import { describe, expect, it } from "vitest";
import { applyFilter, createFilter } from "./processing";

describe("processing", () => {
  it("creates row correction filters and applies reference offset", () => {
    const image = [
      [10, 12, 14],
      [20, 22, 24],
    ];
    const correctionMask = [
      [true, true, false],
      [false, true, true],
    ];
    const refMask = [
      [true, false, false],
      [false, false, true],
    ];

    const filter = createFilter(correctionMask, refMask, image);
    const after = applyFilter(image, filter);

    expect(filter).toEqual([
      [6, 6, 6],
      [-6, -6, -6],
    ]);
    expect(after).toEqual([
      [16, 18, 20],
      [14, 16, 18],
    ]);
  });
});
