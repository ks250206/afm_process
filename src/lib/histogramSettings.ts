export const DEFAULT_HISTOGRAM_BIN_WIDTH = 1e7;

const BIN_WIDTH_PATTERN = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;

export function parseHistogramBinWidth(input: string): number | null {
  const trimmed = input.trim();
  if (!BIN_WIDTH_PATTERN.test(trimmed)) {
    return null;
  }

  const value = Number(trimmed);
  return Number.isFinite(value) ? value : null;
}

export function normalizeHistogramBinWidth(value: number, logX: boolean): number | null {
  if (!Number.isFinite(value)) {
    return null;
  }

  if (logX) {
    return value > 1 ? value : null;
  }

  return value > 0 ? value : null;
}
