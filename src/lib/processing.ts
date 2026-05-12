import type { ImageStats, Mask, Matrix } from "./types";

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
