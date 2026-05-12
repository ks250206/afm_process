export function createLinePath<T>(
  items: T[],
  getX: (item: T) => number,
  getY: (item: T) => number,
): string {
  return items
    .map((item, index) => {
      const command = index === 0 ? "M" : "L";
      return `${command}${getX(item).toFixed(2)},${getY(item).toFixed(2)}`;
    })
    .join(" ");
}

export function formatAxisValue(value: number): string {
  if (value === 0) {
    return "0";
  }
  if (Math.abs(value) >= 10000 || Math.abs(value) < 0.01) {
    return value.toExponential(2);
  }
  return value.toPrecision(3);
}

export function createTicks(min: number, max: number, steps: number, logScale: boolean): number[] {
  if (steps <= 0 || max <= min) {
    return [min, max];
  }

  if (logScale) {
    const minLog = Math.log10(Math.max(min, Number.MIN_VALUE));
    const maxLog = Math.log10(Math.max(max, Number.MIN_VALUE));
    return Array.from(
      { length: steps + 1 },
      (_, index) => 10 ** (minLog + ((maxLog - minLog) / steps) * index),
    );
  }

  return Array.from({ length: steps + 1 }, (_, index) => min + ((max - min) / steps) * index);
}

export function formatTickValue(value: number): string {
  if (Number.isInteger(value) && Math.abs(value) < 1000) {
    return String(value);
  }
  if (Math.abs(value) >= 1000 || Math.abs(value) < 0.01) {
    return value.toExponential(1);
  }
  return value.toPrecision(2);
}

export function plotLabelOffset(width: number, pad: { left: number; right: number }): number {
  return (width - pad.left - pad.right) / 2;
}
