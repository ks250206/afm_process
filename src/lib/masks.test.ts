import { describe, expect, it } from "vitest";
import {
  countMask,
  createMask,
  maskFromRegions,
  normalizeRect,
  regionsFromMask,
  serializeMask,
} from "./masks";
import type { MaskRegion } from "./types";

describe("mask helpers", () => {
  it("creates boolean masks from rectangular regions", () => {
    const regions: MaskRegion[] = [
      { id: "a", mode: "correction", rect: { x0: 1, y0: 1, x1: 3, y1: 3 } },
      { id: "b", mode: "correction", rect: { x0: 0, y0: 0, x1: 1, y1: 1 } },
    ];

    const mask = maskFromRegions(regions, 4, 4);

    expect(countMask(mask)).toBe(5);
    expect(mask[0][0]).toBe(true);
    expect(mask[1][1]).toBe(true);
    expect(mask[3][3]).toBe(false);
  });

  it("converts connected mask components to bounding rectangles", () => {
    const mask = createMask(5, 6);
    mask[1][1] = true;
    mask[1][2] = true;
    mask[2][2] = true;
    mask[4][5] = true;

    const regions = regionsFromMask(mask, "ref");

    expect(regions).toHaveLength(2);
    expect(regions.map((region) => region.rect)).toEqual([
      { x0: 1, y0: 1, x1: 3, y1: 3 },
      { x0: 5, y0: 4, x1: 6, y1: 5 },
    ]);
    expect(regions.every((region) => region.mode === "ref")).toBe(true);
  });

  it("serializes masks as 0/1 JSON for Python compatibility", () => {
    expect(serializeMask([[true, false]])).toBe("[[1,0]]");
  });

  it("normalizes inverted rectangles", () => {
    expect(normalizeRect({ x0: 5, y0: 4, x1: 1, y1: 2 })).toEqual({
      x0: 1,
      y0: 2,
      x1: 5,
      y1: 4,
    });
  });
});
