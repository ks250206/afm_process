import { createTicks, createXAxisTicks, formatAxisValue, formatTickValue } from "./chartGeometry";
import type { ColorRange } from "./colorMap";
import type { HistogramData, HistogramSeries } from "./histogram";

export type HistogramImageKind = "before" | "after";

export type HistogramExportOptions = {
  showCount: boolean;
  showCumulative: boolean;
  logX: boolean;
  logCountY: boolean;
  xRange: ColorRange | null;
};

type Geometry = {
  plotHeight: number;
  plotWidth: number;
  scaleX: (value: number) => number;
  scaleCountY: (value: number) => number;
  scalePercentY: (value: number) => number;
};

const IMAGE_WIDTH = 900;
const IMAGE_HEIGHT = 675;
const PAD = { top: 70, right: 78, bottom: 78, left: 88 };

export function serializeHistogramCsv(histogram: HistogramData): string {
  const rows = [
    [
      "bin_start",
      "bin_end",
      "before_count",
      "before_cumulative_percent",
      "after_count",
      "after_cumulative_percent",
    ],
    ...histogram.series.map((bin) => [
      formatCsvNumber(bin.binStart),
      formatCsvNumber(bin.binEnd),
      String(bin.before),
      formatCsvNumber(bin.beforeCumulative),
      String(bin.after),
      formatCsvNumber(bin.afterCumulative),
    ]),
  ];
  return `${rows.map((row) => row.join(",")).join("\n")}\n`;
}

export function createHistogramCsvBlob(histogram: HistogramData): Blob {
  return new Blob([serializeHistogramCsv(histogram)], { type: "text/csv;charset=utf-8" });
}

export function createHistogramPngBlob(
  histogram: HistogramData,
  kind: HistogramImageKind,
  options: HistogramExportOptions,
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  const ratio = Math.max(window.devicePixelRatio || 1, 2);
  canvas.width = IMAGE_WIDTH * ratio;
  canvas.height = IMAGE_HEIGHT * ratio;
  const context = canvas.getContext("2d");
  if (!context) {
    return Promise.reject(new Error("Canvas is not available."));
  }

  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  drawHistogramExport(context, histogram, kind, options);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error("Histogram PNG export failed."));
      }
    }, "image/png");
  });
}

function drawHistogramExport(
  context: CanvasRenderingContext2D,
  histogram: HistogramData,
  kind: HistogramImageKind,
  options: HistogramExportOptions,
): void {
  const first = histogram.series[0];
  const last = histogram.series[histogram.series.length - 1];
  if (!first || !last) {
    return;
  }

  const xRange = resolveHistogramRange(options.xRange, first.binStart, last.binEnd, options.logX);
  const countMax = kind === "before" ? histogram.beforeMaxCount : histogram.afterMaxCount;
  const countTicks = createCountTicks(countMax, options.logCountY);
  const percentTicks = [25, 50, 75, 100];
  const xTicks = createXAxisTicks(xRange.min, xRange.max, options.logX);
  const geometry = createGeometry(countMax, options.logX, options.logCountY, xRange);
  const countKey = kind === "before" ? "before" : "after";
  const cumulativeKey = kind === "before" ? "beforeCumulative" : "afterCumulative";
  const barColor = kind === "before" ? "rgba(96,165,250,0.68)" : "rgba(45,212,191,0.72)";
  const lineColor = kind === "before" ? "#93c5fd" : "#f472b6";

  context.clearRect(0, 0, IMAGE_WIDTH, IMAGE_HEIGHT);
  context.fillStyle = "#020617";
  context.fillRect(0, 0, IMAGE_WIDTH, IMAGE_HEIGHT);
  context.save();
  context.beginPath();
  context.rect(PAD.left, PAD.top, geometry.plotWidth, geometry.plotHeight);
  context.clip();

  if (options.showCount) {
    drawBars(context, histogram.series, countKey, barColor, geometry);
  }
  if (options.showCumulative) {
    drawCumulativeLine(context, histogram.series, cumulativeKey, lineColor, geometry);
  }
  context.restore();

  drawAxes(context, kind === "before" ? "Before" : "After", xTicks, countTicks, percentTicks, {
    ...geometry,
    logX: options.logX,
    logCountY: options.logCountY,
  });
}

function drawAxes(
  context: CanvasRenderingContext2D,
  title: string,
  xTicks: number[],
  countTicks: number[],
  percentTicks: number[],
  geometry: Geometry & { logX: boolean; logCountY: boolean },
): void {
  const plotBottom = PAD.top + geometry.plotHeight;
  const plotRight = PAD.left + geometry.plotWidth;
  const plotCenterY = PAD.top + geometry.plotHeight / 2;

  context.strokeStyle = "#e2e8f0";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(PAD.left, plotBottom);
  context.lineTo(plotRight, plotBottom);
  context.moveTo(PAD.left, PAD.top);
  context.lineTo(PAD.left, plotBottom);
  context.moveTo(plotRight, PAD.top);
  context.lineTo(plotRight, plotBottom);
  context.stroke();

  context.font = "700 22px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  context.fillStyle = "#e2e8f0";
  context.fillText(title, PAD.left, 42);

  context.font = "18px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  context.textAlign = "center";
  context.fillText("Ω", PAD.left + geometry.plotWidth / 2, IMAGE_HEIGHT - 18);
  context.save();
  context.translate(24, plotCenterY);
  context.rotate(-Math.PI / 2);
  context.fillText("count", 0, 0);
  context.restore();
  context.save();
  context.translate(IMAGE_WIDTH - 18, plotCenterY);
  context.rotate(Math.PI / 2);
  context.fillText("%", 0, 0);
  context.restore();

  context.font = "16px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  context.textAlign = "right";
  context.setLineDash([5, 6]);
  context.strokeStyle = "#334155";
  for (const tick of countTicks) {
    const y = geometry.scaleCountY(tick);
    context.beginPath();
    context.moveTo(PAD.left, y);
    context.lineTo(plotRight, y);
    context.stroke();
    if (geometry.logCountY && tick > 0) {
      drawPowerTick(context, tick, PAD.left - 10, y + 5, "right");
    } else {
      context.fillText(formatTickValue(tick), PAD.left - 10, y + 5);
    }
  }

  context.setLineDash([]);
  context.textAlign = "left";
  for (const tick of percentTicks) {
    const y = geometry.scalePercentY(tick);
    context.beginPath();
    context.moveTo(plotRight, y);
    context.lineTo(plotRight + 6, y);
    context.strokeStyle = "#e2e8f0";
    context.stroke();
    context.fillText(formatTickValue(tick), plotRight + 10, y + 5);
  }

  context.textAlign = "center";
  for (const tick of xTicks) {
    const x = clamp(geometry.scaleX(tick), PAD.left, plotRight);
    context.beginPath();
    context.moveTo(x, plotBottom);
    context.lineTo(x, plotBottom + 6);
    context.strokeStyle = "#e2e8f0";
    context.stroke();
    if (geometry.logX) {
      drawPowerTick(context, tick, x, plotBottom + 28, "center");
    } else {
      context.fillText(formatAxisValue(tick), x, plotBottom + 28);
    }
  }
}

function drawBars(
  context: CanvasRenderingContext2D,
  bins: HistogramSeries[],
  countKey: "before" | "after",
  color: string,
  geometry: Geometry,
): void {
  context.fillStyle = color;
  for (const bin of bins) {
    const x0 = geometry.scaleX(bin.binStart);
    const x1 = geometry.scaleX(bin.binEnd);
    const value = countKey === "before" ? bin.before : bin.after;
    const y = geometry.scaleCountY(value);
    context.fillRect(x0, y, Math.max(1, x1 - x0), PAD.top + geometry.plotHeight - y);
  }
}

function drawCumulativeLine(
  context: CanvasRenderingContext2D,
  bins: HistogramSeries[],
  cumulativeKey: "beforeCumulative" | "afterCumulative",
  color: string,
  geometry: Geometry,
): void {
  context.beginPath();
  bins.forEach((bin, index) => {
    const x = geometry.scaleX((bin.binStart + bin.binEnd) / 2);
    const value = cumulativeKey === "beforeCumulative" ? bin.beforeCumulative : bin.afterCumulative;
    const y = geometry.scalePercentY(value);
    if (index === 0) {
      context.moveTo(x, y);
    } else {
      context.lineTo(x, y);
    }
  });
  context.strokeStyle = color;
  context.lineWidth = 3;
  context.stroke();
}

function createGeometry(
  countMax: number,
  logX: boolean,
  logCountY: boolean,
  xRange: ColorRange,
): Geometry {
  const plotWidth = IMAGE_WIDTH - PAD.left - PAD.right;
  const plotHeight = IMAGE_HEIGHT - PAD.top - PAD.bottom;
  const minX = logX ? Math.log10(Math.max(xRange.min, Number.MIN_VALUE)) : xRange.min;
  const maxX = logX ? Math.log10(Math.max(xRange.max, Number.MIN_VALUE)) : xRange.max;
  const xSpan = Math.max(maxX - minX, Number.MIN_VALUE);

  return {
    plotHeight,
    plotWidth,
    scaleX: (value) => {
      const xValue = logX ? Math.log10(Math.max(value, Number.MIN_VALUE)) : value;
      return PAD.left + ((xValue - minX) / xSpan) * plotWidth;
    },
    scaleCountY: logCountY
      ? (value) => {
          if (value <= 0) {
            return PAD.top + plotHeight;
          }
          const logMax = Math.log10(Math.max(countMax, 1));
          return logMax <= 0
            ? PAD.top
            : PAD.top + plotHeight - (Math.log10(Math.max(value, 1)) / logMax) * plotHeight;
        }
      : (value) => PAD.top + plotHeight - (value / Math.max(countMax, 1)) * plotHeight,
    scalePercentY: (value) => PAD.top + plotHeight - (value / 100) * plotHeight,
  };
}

function createCountTicks(countMax: number, logCountY: boolean): number[] {
  if (!logCountY) {
    return createTicks(0, countMax, 3, false);
  }
  if (countMax <= 1) {
    return [1];
  }
  const maxExponent = Math.floor(Math.log10(countMax));
  const ticks = Array.from({ length: maxExponent + 1 }, (_, index) => 10 ** index);
  const last = ticks.at(-1) ?? 1;
  if (countMax > last) {
    ticks.push(countMax);
  }
  return ticks;
}

function resolveHistogramRange(
  range: ColorRange | null,
  fallbackMin: number,
  fallbackMax: number,
  logX: boolean,
): ColorRange {
  if (
    range &&
    Number.isFinite(range.min) &&
    Number.isFinite(range.max) &&
    range.min < range.max &&
    (!logX || range.min > 0)
  ) {
    return range;
  }
  return { min: fallbackMin, max: fallbackMax };
}

function formatCsvNumber(value: number): string {
  return Number.isFinite(value) ? String(value) : "";
}

function drawPowerTick(
  context: CanvasRenderingContext2D,
  value: number,
  x: number,
  y: number,
  align: CanvasTextAlign,
): void {
  const exponent = String(Math.round(Math.log10(value)));
  context.save();
  context.textAlign = align;
  context.fillText("10", x, y);
  const baseWidth = context.measureText("10").width;
  const exponentX =
    align === "right" ? x : align === "center" ? x + baseWidth * 0.5 : x + baseWidth;
  context.font = "12px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  context.fillText(exponent, exponentX, y - 8);
  context.restore();
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
