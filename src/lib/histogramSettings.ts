export const DEFAULT_HISTOGRAM_BIN_WIDTH = 1e7;
export const DEFAULT_HISTOGRAM_POINTS_PER_DECADE = 10;

const BIN_WIDTH_PATTERN = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
const POINTS_PER_DECADE_PATTERN = /^[1-9]\d*$/;

export function parseHistogramBinWidth(input: string): number | null {
  const trimmed = input.trim();
  if (!BIN_WIDTH_PATTERN.test(trimmed)) {
    return null;
  }

  const value = Number(trimmed);
  return Number.isFinite(value) ? value : null;
}

export function parseHistogramPointsPerDecade(input: string): number | null {
  const trimmed = input.trim();
  if (!POINTS_PER_DECADE_PATTERN.test(trimmed)) {
    return null;
  }

  const value = Number(trimmed);
  return Number.isSafeInteger(value) ? value : null;
}

export function normalizeHistogramBinWidth(value: number): number | null {
  if (!Number.isFinite(value)) {
    return null;
  }

  return value > 0 ? value : null;
}
