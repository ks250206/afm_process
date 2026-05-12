export const DEFAULT_HISTOGRAM_BIN_WIDTH = 1e7;

export function normalizeHistogramBinWidth(value: number, logX: boolean): number | null {
  if (!Number.isFinite(value)) {
    return null;
  }

  if (logX) {
    return value > 1 ? value : null;
  }

  return value > 0 ? value : null;
}
