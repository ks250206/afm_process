import type { Matrix } from "./types";

export type HistogramSeries = {
  binStart: number;
  binEnd: number;
  before: number;
  after: number;
  beforeCumulative: number;
  afterCumulative: number;
};

export type HistogramData = {
  beforeMaxCount: number;
  afterMaxCount: number;
  series: HistogramSeries[];
};

export function createHistogramData(
  before: Matrix,
  after: Matrix,
  binWidth: number,
  pointsPerDecade: number,
  useLogX: boolean,
): HistogramData {
  return createHistogramDataFromValues(
    matrixToFiniteValues(before),
    matrixToFiniteValues(after),
    binWidth,
    pointsPerDecade,
    useLogX,
  );
}

export function createHistogramDataFromValues(
  beforeInput: ArrayLike<number>,
  afterInput: ArrayLike<number>,
  binWidth: number,
  pointsPerDecade: number,
  useLogX: boolean,
): HistogramData {
  const beforeValues = finiteValues(beforeInput);
  const afterValues = finiteValues(afterInput);
  const totalLength = beforeValues.length + afterValues.length;

  if (totalLength === 0 || binWidth <= 0 || pointsPerDecade <= 0) {
    return { beforeMaxCount: 0, afterMaxCount: 0, series: [] };
  }

  const { min, max } = getCombinedRange(beforeValues, afterValues);
  if (max <= min) {
    return {
      beforeMaxCount: beforeValues.length,
      afterMaxCount: afterValues.length,
      series: [
        {
          binStart: min,
          binEnd: max,
          before: beforeValues.length,
          after: afterValues.length,
          beforeCumulative: 100,
          afterCumulative: 100,
        },
      ],
    };
  }

  const bins = useLogX
    ? createLogBins(beforeValues, afterValues, binWidth, pointsPerDecade)
    : createLinearBins(min, max, binWidth);
  const beforeCounts = countBins(beforeValues, bins);
  const afterCounts = countBins(afterValues, bins);
  const beforeTotal = Math.max(beforeValues.length, 1);
  const afterTotal = Math.max(afterValues.length, 1);
  let beforeRunning = 0;
  let afterRunning = 0;

  return {
    beforeMaxCount: Math.max(getMax(beforeCounts), 1),
    afterMaxCount: Math.max(getMax(afterCounts), 1),
    series: bins.slice(0, -1).map((binStart, index) => {
      beforeRunning += beforeCounts[index];
      afterRunning += afterCounts[index];
      return {
        binStart,
        binEnd: bins[index + 1],
        before: beforeCounts[index],
        after: afterCounts[index],
        beforeCumulative: (beforeRunning / beforeTotal) * 100,
        afterCumulative: (afterRunning / afterTotal) * 100,
      };
    }),
  };
}

function matrixToFiniteValues(matrix: Matrix): number[] {
  const values: number[] = [];
  for (const row of matrix) {
    for (const value of row) {
      if (Number.isFinite(value)) {
        values.push(value);
      }
    }
  }
  return values;
}

function finiteValues(input: ArrayLike<number>): number[] {
  const values: number[] = [];
  for (let index = 0; index < input.length; index += 1) {
    const value = input[index];
    if (Number.isFinite(value)) {
      values.push(value);
    }
  }
  return values;
}

function createLinearBins(min: number, max: number, binWidth: number): number[] {
  const start = Math.floor(min / binWidth) * binWidth;
  const end = Math.ceil(max / binWidth) * binWidth;
  const count = Math.max(1, Math.ceil((end - start) / binWidth));
  return Array.from({ length: count + 1 }, (_, index) => start + index * binWidth);
}

function createLogBins(
  beforeValues: number[],
  afterValues: number[],
  fallbackBinWidth: number,
  pointsPerDecade: number,
): number[] {
  const positiveBefore = beforeValues.filter((value) => value > 0);
  const positiveAfter = afterValues.filter((value) => value > 0);
  if (positiveBefore.length + positiveAfter.length === 0) {
    const { min, max } = getCombinedRange(beforeValues, afterValues);
    return createLinearBins(min, max, fallbackBinWidth);
  }

  const { min, max } = getCombinedRange(positiveBefore, positiveAfter);
  const minLog = Math.log10(min);
  const maxLog = Math.log10(max);
  const start = Math.floor(minLog * pointsPerDecade) / pointsPerDecade;
  const end = Math.ceil(maxLog * pointsPerDecade) / pointsPerDecade;
  const count = Math.max(1, Math.ceil((end - start) * pointsPerDecade));
  return Array.from({ length: count + 1 }, (_, index) => 10 ** (start + index / pointsPerDecade));
}

function getCombinedRange(first: number[], second: number[]): { min: number; max: number } {
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (const value of first) {
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  for (const value of second) {
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  return { min, max };
}

function getMax(values: number[]): number {
  let max = Number.NEGATIVE_INFINITY;
  for (const value of values) {
    max = Math.max(max, value);
  }
  return max;
}

function countBins(values: number[], bins: number[]): number[] {
  const counts = Array.from({ length: Math.max(bins.length - 1, 0) }, () => 0);
  for (const value of values) {
    const index = findBinIndex(value, bins);
    if (index !== null) {
      counts[index] += 1;
    }
  }
  return counts;
}

function findBinIndex(value: number, bins: number[]): number | null {
  if (bins.length < 2 || value < bins[0] || value > bins[bins.length - 1]) {
    return null;
  }

  if (value === bins[bins.length - 1]) {
    return bins.length - 2;
  }

  let low = 0;
  let high = bins.length - 2;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (value >= bins[mid] && value < bins[mid + 1]) {
      return mid;
    }
    if (value < bins[mid]) {
      high = mid - 1;
    } else {
      low = mid + 1;
    }
  }

  return null;
}
