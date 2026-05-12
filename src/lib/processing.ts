import type { ImageStats, Mask, Matrix } from "./types";

export type ProcessingScale = "linear" | "log";

export function createFilter(correctionMask: Mask, refMask: Mask, image: Matrix): Matrix {
  const refAverage = getMaskedAverage(refMask, image, "ref");
  const rows = image.length;
  const cols = image[0]?.length ?? 0;

  return Array.from({ length: rows }, (_, y) => {
    let sum = 0;
    let count = 0;

    for (let x = 0; x < cols; x += 1) {
      if (correctionMask[y][x]) {
        sum += image[y][x];
        count += 1;
      }
    }

    const rowAverage = count === 0 ? 0 : sum / count;
    const value = rowAverage === 0 ? 0 : refAverage - rowAverage;
    return Array.from({ length: cols }, () => value);
  });
}

export function applyFilter(image: Matrix, filter: Matrix): Matrix {
  return image.map((row, y) => row.map((value, x) => value + filter[y][x]));
}

export function processImage(
  correctionMask: Mask,
  refMask: Mask,
  image: Matrix,
  scale: ProcessingScale = "linear",
): { filter: Matrix; after: Matrix } {
  if (scale === "linear") {
    const filter = createFilter(correctionMask, refMask, image);
    return { filter, after: applyFilter(image, filter) };
  }

  const positiveFloor = getPositiveFloor(image);
  if (positiveFloor === null) {
    throw new Error("Log filter requires at least one positive finite image value.");
  }

  const logImage = logTransform(image, positiveFloor);
  const filter = createFilter(correctionMask, refMask, logImage);
  return { filter, after: applyLogFilter(logImage, filter) };
}

export function logTransform(image: Matrix, positiveFloor: number): Matrix {
  return image.map((row) =>
    row.map((value) => Math.log10(Math.max(value, positiveFloor, Number.MIN_VALUE))),
  );
}

function applyLogFilter(logImage: Matrix, filter: Matrix): Matrix {
  return logImage.map((row, y) => row.map((value, x) => 10 ** (value + filter[y][x])));
}

function getPositiveFloor(image: Matrix): number | null {
  let floor = Number.POSITIVE_INFINITY;
  for (const row of image) {
    for (const value of row) {
      if (Number.isFinite(value) && value > 0) {
        floor = Math.min(floor, value);
      }
    }
  }

  return Number.isFinite(floor) ? floor : null;
}

export function getStats(image: Matrix): ImageStats {
  const values = image.flat();
  return {
    rows: image.length,
    cols: image[0]?.length ?? 0,
    min: Math.min(...values),
    max: Math.max(...values),
  };
}

function getMaskedAverage(mask: Mask, image: Matrix, label: string): number {
  let sum = 0;
  let count = 0;

  for (let y = 0; y < image.length; y += 1) {
    for (let x = 0; x < image[y].length; x += 1) {
      if (mask[y][x]) {
        sum += image[y][x];
        count += 1;
      }
    }
  }

  if (count === 0) {
    throw new Error(`${label} mask が空です。補正基準の矩形を追加してください。`);
  }

  return sum / count;
}
