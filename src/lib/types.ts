export type Matrix = number[][];
export type Mask = boolean[][];

export type MaskMode = "correction" | "ref";
export type ViewMode = "before" | "after" | "correctionMask" | "refMask" | "filter";
export type ResizeHandle = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

export type Rect = {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
};

export type Point = {
  x: number;
  y: number;
};

export type MaskRegion = {
  id: string;
  mode: MaskMode;
  rect: Rect;
};

export type DragOperation =
  | {
      type: "create";
      mode: MaskMode;
      start: Point;
    }
  | {
      type: "move";
      id: string;
      start: Point;
      rect: Rect;
    }
  | {
      type: "resize";
      id: string;
      handle: ResizeHandle;
      start: Point;
      rect: Rect;
    };

export type ImageStats = {
  rows: number;
  cols: number;
  min: number;
  max: number;
};
