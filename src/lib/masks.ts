import type { Mask, MaskMode, MaskRegion, Matrix, Rect } from "./types";

export function createMask(rows: number, cols: number): Mask {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => false));
}

export function cloneMask(mask: Mask): Mask {
  return mask.map((row) => [...row]);
}

export function createDefaultRefMask(rows: number, cols: number): Mask {
  const mask = createMask(rows, cols);
  return applyRect(mask, { x0: 60, y0: 10, x1: 80, y1: 30 });
}

export function createDefaultRefRegions(): MaskRegion[] {
  return [{ id: createRegionId(), mode: "ref", rect: { x0: 60, y0: 10, x1: 80, y1: 30 } }];
}

export function createDefaultCorrectionMask(rows: number, cols: number): Mask {
  return [
    { x0: 141, y0: 180, x1: 155, y1: 204 },
    { x0: 110, y0: 138, x1: 136, y1: 165 },
    { x0: 0, y0: 22, x1: 20, y1: 86 },
    { x0: 30, y0: 66, x1: 48, y1: 115 },
    { x0: 134, y0: 149, x1: 148, y1: 180 },
  ].reduce((mask, rect) => applyRect(mask, rect), createMask(rows, cols));
}

export function createDefaultCorrectionRegions(): MaskRegion[] {
  return [
    { x0: 141, y0: 180, x1: 155, y1: 204 },
    { x0: 110, y0: 138, x1: 136, y1: 165 },
    { x0: 0, y0: 22, x1: 20, y1: 86 },
    { x0: 30, y0: 66, x1: 48, y1: 115 },
    { x0: 134, y0: 149, x1: 148, y1: 180 },
  ].map((rect) => ({ id: createRegionId(), mode: "correction", rect }));
}

export function applyRect(mask: Mask, rect: Rect): Mask {
  const next = cloneMask(mask);
  const rows = next.length;
  const cols = next[0]?.length ?? 0;
  const x0 = clamp(Math.min(rect.x0, rect.x1), 0, cols);
  const x1 = clamp(Math.max(rect.x0, rect.x1), 0, cols);
  const y0 = clamp(Math.min(rect.y0, rect.y1), 0, rows);
  const y1 = clamp(Math.max(rect.y0, rect.y1), 0, rows);

  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      next[y][x] = true;
    }
  }

  return next;
}

export function maskFromRegions(regions: MaskRegion[], rows: number, cols: number): Mask {
  return regions.reduce((mask, region) => applyRect(mask, region.rect), createMask(rows, cols));
}

export function maskToMatrix(mask: Mask): Matrix {
  return mask.map((row) => row.map((value) => (value ? 1 : 0)));
}

export function parseMaskJson(text: string, rows: number, cols: number): Mask {
  const parsed: unknown = JSON.parse(text);

  if (!Array.isArray(parsed) || parsed.length !== rows) {
    throw new Error(`mask の行数が画像と一致しません。expected=${rows}`);
  }

  return parsed.map((row, y) => {
    if (!Array.isArray(row) || row.length !== cols) {
      throw new Error(`mask の列数が画像と一致しません。row=${y + 1}, expected=${cols}`);
    }

    return row.map((value) => {
      if (value === true || value === 1) {
        return true;
      }
      if (value === false || value === 0) {
        return false;
      }
      throw new Error("mask は boolean または 0/1 の 2D 配列である必要があります。");
    });
  });
}

export function serializeMask(mask: Mask): string {
  return JSON.stringify(mask.map((row) => row.map((value) => (value ? 1 : 0))));
}

export function regionsFromMask(mask: Mask, mode: MaskMode): MaskRegion[] {
  const rows = mask.length;
  const cols = mask[0]?.length ?? 0;
  const seen = createMask(rows, cols);
  const regions: MaskRegion[] = [];

  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      if (!mask[y][x] || seen[y][x]) {
        continue;
      }

      const queue = [{ x, y }];
      seen[y][x] = true;
      let minX = x;
      let maxX = x;
      let minY = y;
      let maxY = y;

      for (let cursor = 0; cursor < queue.length; cursor += 1) {
        const point = queue[cursor];
        minX = Math.min(minX, point.x);
        maxX = Math.max(maxX, point.x);
        minY = Math.min(minY, point.y);
        maxY = Math.max(maxY, point.y);

        for (const next of getNeighbors(point.x, point.y, rows, cols)) {
          if (mask[next.y][next.x] && !seen[next.y][next.x]) {
            seen[next.y][next.x] = true;
            queue.push(next);
          }
        }
      }

      regions.push({
        id: createRegionId(),
        mode,
        rect: { x0: minX, y0: minY, x1: maxX + 1, y1: maxY + 1 },
      });
    }
  }

  return regions;
}

export function countMask(mask: Mask): number {
  return mask.reduce(
    (total, row) => total + row.reduce((rowTotal, value) => rowTotal + (value ? 1 : 0), 0),
    0,
  );
}

export function normalizeRect(rect: Rect): Rect {
  return {
    x0: Math.min(rect.x0, rect.x1),
    y0: Math.min(rect.y0, rect.y1),
    x1: Math.max(rect.x0, rect.x1),
    y1: Math.max(rect.y0, rect.y1),
  };
}

export function clampRect(rect: Rect, rows: number, cols: number): Rect {
  const normalized = normalizeRect(rect);
  return {
    x0: clamp(normalized.x0, 0, cols),
    y0: clamp(normalized.y0, 0, rows),
    x1: clamp(normalized.x1, 0, cols),
    y1: clamp(normalized.y1, 0, rows),
  };
}

export function createRegionId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
}

function getNeighbors(
  x: number,
  y: number,
  rows: number,
  cols: number,
): Array<{ x: number; y: number }> {
  return [
    { x: x + 1, y },
    { x: x - 1, y },
    { x, y: y + 1 },
    { x, y: y - 1 },
  ].filter((point) => point.x >= 0 && point.x < cols && point.y >= 0 && point.y < rows);
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
