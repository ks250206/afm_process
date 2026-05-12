import { clampRect, normalizeRect } from "./masks";
import type { MaskMode, MaskRegion, Point, Rect, ResizeHandle } from "./types";

export const HANDLE_SIZE = 5;
export const MIN_REGION_SIZE = 2;

export function getRegionLabel(region: MaskRegion, regions: MaskRegion[]): string {
  const prefix = region.mode === "correction" ? "C" : "R";
  const index = regions
    .filter((item) => item.mode === region.mode)
    .findIndex((item) => item.id === region.id);
  return `${prefix}${index + 1}`;
}

export function getMaskColors(
  mode: MaskMode,
  active: boolean,
  selected: boolean,
): { fill: string; stroke: string } {
  if (mode === "correction") {
    return {
      fill: selected
        ? "rgba(20, 184, 166, 0.36)"
        : active
          ? "rgba(20, 184, 166, 0.28)"
          : "rgba(20, 184, 166, 0.12)",
      stroke: selected || active ? "#0f766e" : "#5eead4",
    };
  }

  return {
    fill: selected
      ? "rgba(59, 130, 246, 0.34)"
      : active
        ? "rgba(59, 130, 246, 0.26)"
        : "rgba(59, 130, 246, 0.14)",
    stroke: selected || active ? "#1d4ed8" : "#60a5fa",
  };
}

export function hitRegion(regions: MaskRegion[], point: Point): MaskRegion | null {
  for (const region of [...regions].reverse()) {
    const rect = normalizeRect(region.rect);
    if (point.x >= rect.x0 && point.x <= rect.x1 && point.y >= rect.y0 && point.y <= rect.y1) {
      return region;
    }
  }
  return null;
}

export function hitResizeHandle(rect: Rect, point: Point): ResizeHandle | null {
  const handles = getHandlePoints(normalizeRect(rect));
  for (const handle of handles) {
    if (
      Math.abs(point.x - handle.x) <= HANDLE_SIZE &&
      Math.abs(point.y - handle.y) <= HANDLE_SIZE
    ) {
      return handle.handle;
    }
  }
  return null;
}

export function getHandlePoints(rect: Rect): Array<Point & { handle: ResizeHandle }> {
  const midX = (rect.x0 + rect.x1) / 2;
  const midY = (rect.y0 + rect.y1) / 2;
  return [
    { handle: "nw", x: rect.x0, y: rect.y0 },
    { handle: "n", x: midX, y: rect.y0 },
    { handle: "ne", x: rect.x1, y: rect.y0 },
    { handle: "e", x: rect.x1, y: midY },
    { handle: "se", x: rect.x1, y: rect.y1 },
    { handle: "s", x: midX, y: rect.y1 },
    { handle: "sw", x: rect.x0, y: rect.y1 },
    { handle: "w", x: rect.x0, y: midY },
  ];
}

export function moveRect(rect: Rect, dx: number, dy: number, rows: number, cols: number): Rect {
  const normalized = normalizeRect(rect);
  const width = normalized.x1 - normalized.x0;
  const height = normalized.y1 - normalized.y0;
  const x0 = clamp(normalized.x0 + dx, 0, cols - width);
  const y0 = clamp(normalized.y0 + dy, 0, rows - height);
  return { x0, y0, x1: x0 + width, y1: y0 + height };
}

export function resizeRect(
  rect: Rect,
  handle: ResizeHandle,
  dx: number,
  dy: number,
  rows: number,
  cols: number,
): Rect {
  const next = { ...normalizeRect(rect) };
  if (handle.includes("w")) {
    next.x0 += dx;
  }
  if (handle.includes("e")) {
    next.x1 += dx;
  }
  if (handle.includes("n")) {
    next.y0 += dy;
  }
  if (handle.includes("s")) {
    next.y1 += dy;
  }

  if (next.x1 - next.x0 < MIN_REGION_SIZE) {
    if (handle.includes("w")) {
      next.x0 = next.x1 - MIN_REGION_SIZE;
    } else {
      next.x1 = next.x0 + MIN_REGION_SIZE;
    }
  }

  if (next.y1 - next.y0 < MIN_REGION_SIZE) {
    if (handle.includes("n")) {
      next.y0 = next.y1 - MIN_REGION_SIZE;
    } else {
      next.y1 = next.y0 + MIN_REGION_SIZE;
    }
  }

  return clampRect(next, rows, cols);
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
