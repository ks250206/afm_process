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

export function createXAxisTicks(min: number, max: number, logScale: boolean): number[] {
  if (max <= min) {
    return [min, max];
  }

  return logScale ? createLogPowerTicks(min, max) : createNiceLinearTicks(min, max, 4);
}

export function createCountAxis(max: number, logScale: boolean): { max: number; ticks: number[] } {
  if (max <= 1) {
    return { max: 1, ticks: logScale ? [1] : [0, 1] };
  }

  if (logScale) {
    const axisMax = 10 ** Math.ceil(Math.log10(max));
    const exponentMax = Math.round(Math.log10(axisMax));
    return {
      max: axisMax,
      ticks: Array.from({ length: exponentMax + 1 }, (_, index) => 10 ** index),
    };
  }

  const interval = niceInterval(max / 3);
  const axisMax = normalizeTickValue(Math.ceil(max / interval) * interval);
  const ticks: number[] = [];
  for (let value = 0; value <= axisMax + interval * 1e-9; value += interval) {
    ticks.push(normalizeTickValue(value));
  }

  return { max: axisMax, ticks };
}

function createLogPowerTicks(min: number, max: number): number[] {
  const minExponent = Math.ceil(Math.log10(Math.max(min, Number.MIN_VALUE)));
  const maxExponent = Math.floor(Math.log10(Math.max(max, Number.MIN_VALUE)));
  const ticks = Array.from(
    { length: Math.max(maxExponent - minExponent + 1, 0) },
    (_, index) => 10 ** (minExponent + index),
  );

  if (ticks.length > 0) {
    return ticks;
  }

  const exponent = Math.round((Math.log10(min) + Math.log10(max)) / 2);
  return [10 ** exponent];
}

function createNiceLinearTicks(min: number, max: number, targetCount: number): number[] {
  const range = max - min;
  const interval = niceInterval(range / Math.max(targetCount, 1));
  const start = Math.ceil(min / interval) * interval;
  const end = Math.floor(max / interval) * interval;
  const ticks: number[] = [];

  for (let value = start; value <= end + interval * 1e-9; value += interval) {
    ticks.push(normalizeTickValue(value));
  }

  return ticks.length > 0 ? ticks : [min, max];
}

function niceInterval(rawInterval: number): number {
  const exponent = Math.floor(Math.log10(rawInterval));
  const fraction = rawInterval / 10 ** exponent;
  const niceFraction = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10;
  return niceFraction * 10 ** exponent;
}

function normalizeTickValue(value: number): number {
  if (Object.is(value, -0)) {
    return 0;
  }
  return Number(value.toPrecision(12));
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
