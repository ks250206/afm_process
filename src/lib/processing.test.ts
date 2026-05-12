import { describe, expect, it } from "vitest";
import { applyFilter, createFilter, logTransform, processImage } from "./processing";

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

  it("keeps linear processing compatible with createFilter and applyFilter", () => {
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

    const processed = processImage(correctionMask, refMask, image, "linear");

    expect(processed.filter).toEqual(createFilter(correctionMask, refMask, image));
    expect(processed.after).toEqual(applyFilter(image, processed.filter));
  });

  it("creates log-domain filters and converts after values back to source scale", () => {
    const image = [
      [10, 100],
      [100, 1000],
    ];
    const correctionMask = [
      [true, false],
      [true, false],
    ];
    const refMask = [
      [false, true],
      [false, false],
    ];

    const processed = processImage(correctionMask, refMask, image, "log");

    expect(processed.filter).toEqual([
      [1, 1],
      [0, 0],
    ]);
    expect(processed.after[0][0]).toBeCloseTo(100);
    expect(processed.after[0][1]).toBeCloseTo(1000);
    expect(processed.after[1][0]).toBeCloseTo(100);
    expect(processed.after[1][1]).toBeCloseTo(1000);
  });

  it("clamps non-positive image values to the positive floor before log transform", () => {
    expect(logTransform([[0, -1, 10]], 10)).toEqual([[1, 1, 1]]);
  });

  it("throws when log processing has no positive finite image values", () => {
    expect(() => processImage([[true]], [[true]], [[0]], "log")).toThrow(
      "Log filter requires at least one positive finite image value.",
    );
  });
});
