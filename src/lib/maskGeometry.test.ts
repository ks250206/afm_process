import { describe, expect, it } from "vitest";
import { getRegionLabel, hitRegion, hitResizeHandle, moveRect, resizeRect } from "./maskGeometry";
import type { MaskRegion } from "./types";

describe("mask geometry", () => {
  const regions: MaskRegion[] = [
    { id: "c1", mode: "correction", rect: { x0: 1, y0: 1, x1: 4, y1: 4 } },
    { id: "r1", mode: "ref", rect: { x0: 10, y0: 10, x1: 13, y1: 13 } },
    { id: "c2", mode: "correction", rect: { x0: 2, y0: 2, x1: 5, y1: 5 } },
  ];

  it("labels regions by mode-local display order", () => {
    expect(getRegionLabel(regions[0], regions)).toBe("C1");
    expect(getRegionLabel(regions[1], regions)).toBe("R1");
    expect(getRegionLabel(regions[2], regions)).toBe("C2");
  });

  it("hits the top-most region first", () => {
    expect(hitRegion(regions, { x: 3, y: 3 })?.id).toBe("c2");
    expect(hitRegion(regions, { x: 11, y: 11 })?.id).toBe("r1");
    expect(hitRegion(regions, { x: 20, y: 20 })).toBeNull();
  });

  it("detects resize handles with the editing hit area", () => {
    expect(hitResizeHandle({ x0: 10, y0: 10, x1: 20, y1: 20 }, { x: 10, y: 10 })).toBe("nw");
    expect(hitResizeHandle({ x0: 10, y0: 10, x1: 30, y1: 30 }, { x: 20, y: 10 })).toBe("n");
    expect(hitResizeHandle({ x0: 10, y0: 10, x1: 20, y1: 20 }, { x: 50, y: 50 })).toBeNull();
  });

  it("moves rectangles inside the image bounds", () => {
    expect(moveRect({ x0: 2, y0: 3, x1: 5, y1: 7 }, -10, 10, 10, 10)).toEqual({
      x0: 0,
      y0: 6,
      x1: 3,
      y1: 10,
    });
  });

  it("resizes rectangles with a minimum size and clamps to bounds", () => {
    expect(resizeRect({ x0: 2, y0: 2, x1: 6, y1: 6 }, "nw", 10, 10, 10, 10)).toEqual({
      x0: 4,
      y0: 4,
      x1: 6,
      y1: 6,
    });
  });
});
