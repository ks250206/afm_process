import type { Mask, Matrix } from "./types";

export type Palette = "inferno" | "hot" | "gray";
export type ColorScale = "linear" | "log";
export type ColorRange = { min: number; max: number };

type DrawMatrixOptions = {
  overlay?: Mask;
  range?: ColorRange | null;
  scale?: ColorScale;
};

const INFERNO_STOPS: Array<[number, number, number]> = [
  [0, 0, 4],
  [40, 11, 84],
  [101, 21, 110],
  [159, 42, 99],
  [212, 72, 66],
  [245, 125, 21],
  [250, 193, 39],
  [252, 255, 164],
];

export function drawMatrix(
  canvas: HTMLCanvasElement,
  matrix: Matrix,
  palette: Palette,
  options: DrawMatrixOptions = {},
): void {
  const rows = matrix.length;
  const cols = matrix[0]?.length ?? 0;
  canvas.width = cols;
  canvas.height = rows;

  const context = canvas.getContext("2d");
  if (!context) {
    return;
  }

  const imageData = context.createImageData(cols, rows);
  const range = resolveColorRange(matrix, options.range);
  const scale = options.scale ?? "linear";

  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const index = (y * cols + x) * 4;
      const normalized = normalizeColorValue(matrix[y][x], range, scale);
      const [r, g, b] = getColor(normalized, palette);
      const isOverlay = options.overlay?.[y]?.[x] ?? false;

      imageData.data[index] = isOverlay ? Math.round(r * 0.45 + 23 * 0.55) : r;
      imageData.data[index + 1] = isOverlay ? Math.round(g * 0.45 + 139 * 0.55) : g;
      imageData.data[index + 2] = isOverlay ? Math.round(b * 0.45 + 226 * 0.55) : b;
      imageData.data[index + 3] = 255;
    }
  }

  context.putImageData(imageData, 0, 0);
}

export function getMatrixRange(matrix: Matrix): ColorRange {
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;

  for (const row of matrix) {
    for (const value of row) {
      if (Number.isFinite(value)) {
        min = Math.min(min, value);
        max = Math.max(max, value);
      }
    }
  }

  if (!Number.isFinite(min) || !Number.isFinite(max)) {
    return { min: 0, max: 0 };
  }

  return { min, max };
}

export function normalizeColorValue(
  value: number,
  range: ColorRange,
  scale: ColorScale = "linear",
): number {
  if (scale === "log") {
    return clamp(normalizeLogValue(value, range), 0, 1);
  }
  return clamp(normalizeLinearValue(value, range), 0, 1);
}

export function resolveColorRange(matrix: Matrix, range?: ColorRange | null): ColorRange {
  if (range && Number.isFinite(range.min) && Number.isFinite(range.max) && range.min < range.max) {
    return range;
  }
  return getMatrixRange(matrix);
}

function normalizeLinearValue(value: number, range: ColorRange): number {
  const { min, max } = range;
  const region = max - min;
  if (region === 0) {
    return max === 0 ? 0 : 1;
  }
  return (value - min) / region;
}

function normalizeLogValue(value: number, range: ColorRange): number {
  const logMin = Math.log10(Math.max(range.min, Number.MIN_VALUE));
  const logMax = Math.log10(Math.max(range.max, Number.MIN_VALUE));
  const region = logMax - logMin;
  if (region === 0) {
    return 0;
  }

  const clamped = Math.max(value, range.min, Number.MIN_VALUE);
  return (Math.log10(clamped) - logMin) / region;
}

function getColor(value: number, palette: Palette): [number, number, number] {
  const byte = Math.trunc(clamp(value, 0, 1) * 255);

  if (palette === "gray") {
    return [byte, byte, byte];
  }

  if (palette === "hot") {
    return [clamp(3 * byte, 0, 255), clamp(3 * byte - 255, 0, 255), clamp(3 * byte - 510, 0, 255)];
  }

  return interpolateInferno(value);
}

function interpolateInferno(value: number): [number, number, number] {
  const scaled = clamp(value, 0, 1) * (INFERNO_STOPS.length - 1);
  const lower = Math.floor(scaled);
  const upper = Math.min(lower + 1, INFERNO_STOPS.length - 1);
  const t = scaled - lower;
  const a = INFERNO_STOPS[lower];
  const b = INFERNO_STOPS[upper];

  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
