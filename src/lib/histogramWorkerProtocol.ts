import type { HistogramData } from "./histogram";
import type { Matrix } from "./types";

export type HistogramWorkerRequest = {
  requestId: number;
  beforeBuffer: ArrayBufferLike;
  afterBuffer: ArrayBufferLike;
  binWidth: number;
  pointsPerDecade: number;
  logX: boolean;
};

export type HistogramWorkerResponse =
  | {
      requestId: number;
      histogram: HistogramData;
      error?: never;
    }
  | {
      requestId: number;
      histogram?: never;
      error: string;
    };

export function matrixToFloat64Array(matrix: Matrix): Float64Array {
  const rows = matrix.length;
  const cols = matrix[0]?.length ?? 0;
  const values = new Float64Array(rows * cols);
  let index = 0;

  for (const row of matrix) {
    for (let x = 0; x < cols; x += 1) {
      values[index] = row[x] ?? Number.NaN;
      index += 1;
    }
  }

  return values;
}
