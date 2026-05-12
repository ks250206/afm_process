import { useEffect, useRef, useState } from "react";
import {
  createTicks,
  formatAxisValue,
  formatTickValue,
  plotLabelOffset,
} from "../lib/chartGeometry";
import type { HistogramData, HistogramSeries } from "../lib/histogram";
import { normalizeHistogramBinWidth } from "../lib/histogramSettings";

type HistogramPanelProps = {
  histogram: HistogramData | null;
  isLoading: boolean;
  histogramError: string | null;
  binWidth: number;
  onBinWidthChange: (value: number) => void;
  showCount: boolean;
  onShowCountChange: (value: boolean) => void;
  showCumulative: boolean;
  onShowCumulativeChange: (value: boolean) => void;
  logX: boolean;
  onLogXChange: (value: boolean) => void;
};

export function HistogramPanel({
  histogram,
  isLoading,
  histogramError,
  binWidth,
  onBinWidthChange,
  showCount,
  onShowCountChange,
  showCumulative,
  onShowCumulativeChange,
  logX,
  onLogXChange,
}: HistogramPanelProps) {
  const [binWidthInput, setBinWidthInput] = useState(() => formatBinWidthInput(binWidth));
  const [isEditingBinWidth, setIsEditingBinWidth] = useState(false);

  useEffect(() => {
    if (!isEditingBinWidth) {
      setBinWidthInput(formatBinWidthInput(binWidth));
    }
  }, [binWidth, isEditingBinWidth]);

  function commitBinWidth(): void {
    const next = Number(binWidthInput);
    const normalized = normalizeHistogramBinWidth(next, logX);
    setIsEditingBinWidth(false);

    if (normalized !== null) {
      onBinWidthChange(normalized);
      setBinWidthInput(formatBinWidthInput(normalized));
    } else {
      setBinWidthInput(formatBinWidthInput(binWidth));
    }
  }

  return (
    <article className="flex min-h-0 min-w-0 flex-col rounded border border-slate-200 bg-white p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900">Histogram</h3>
        <span className="text-xs text-slate-500">before / after</span>
      </div>
      <div className="relative flex min-h-0 flex-1">
        <HistogramChart
          histogram={histogram}
          showCount={showCount}
          showCumulative={showCumulative}
          logX={logX}
          isLoading={isLoading}
        />
        {isLoading ? (
          <div className="absolute inset-0 flex items-center justify-center rounded bg-slate-950/35">
            <div className="flex items-center gap-2 rounded bg-white/90 px-3 py-2 text-xs font-medium text-slate-700 shadow">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-teal-600" />
              Calculating...
            </div>
          </div>
        ) : null}
      </div>
      {histogramError ? <p className="mt-2 text-xs text-red-600">{histogramError}</p> : null}
      <div className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 text-xs">
        <label className="text-slate-600" htmlFor="histogram-bin-width">
          Bin width
        </label>
        <input
          id="histogram-bin-width"
          className="rounded border border-slate-200 px-2 py-1 text-right tabular-nums"
          type="text"
          inputMode="decimal"
          value={binWidthInput}
          onChange={(event) => setBinWidthInput(event.target.value)}
          onFocus={() => setIsEditingBinWidth(true)}
          onBlur={commitBinWidth}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.currentTarget.blur();
            }
          }}
        />
        <label className="col-span-2 flex items-center gap-2 text-slate-700">
          <input
            type="checkbox"
            checked={showCount}
            onChange={(event) => onShowCountChange(event.target.checked)}
          />
          Count distribution
        </label>
        <label className="col-span-2 flex items-center gap-2 text-slate-700">
          <input
            type="checkbox"
            checked={showCumulative}
            onChange={(event) => onShowCumulativeChange(event.target.checked)}
          />
          Cumulative distribution [%]
        </label>
        <label className="col-span-2 flex items-center gap-2 text-slate-700">
          <input
            type="checkbox"
            checked={logX}
            onChange={(event) => onLogXChange(event.target.checked)}
          />
          Log x-axis
        </label>
      </div>
    </article>
  );
}

function HistogramChart({
  histogram,
  showCount,
  showCumulative,
  logX,
  isLoading,
}: {
  histogram: HistogramData | null;
  showCount: boolean;
  showCumulative: boolean;
  logX: boolean;
  isLoading: boolean;
}) {
  const width = 360;
  const height = 128;
  const pad = { top: 24, right: 34, bottom: 28, left: 46 };
  const plotWidth = width - pad.left - pad.right;
  const plotHeight = height - pad.top - pad.bottom;

  if (!histogram || histogram.series.length === 0) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center rounded border border-slate-200 bg-slate-950 text-sm text-slate-400">
        {isLoading ? "Calculating..." : "No histogram data"}
      </div>
    );
  }

  const first = histogram.series[0];
  const last = histogram.series[histogram.series.length - 1];
  const minX = logX ? Math.log10(Math.max(first.binStart, Number.MIN_VALUE)) : first.binStart;
  const maxX = logX ? Math.log10(Math.max(last.binEnd, Number.MIN_VALUE)) : last.binEnd;
  const scaleX = (value: number) => {
    const xValue = logX ? Math.log10(Math.max(value, Number.MIN_VALUE)) : value;
    return pad.left + ((xValue - minX) / Math.max(maxX - minX, Number.MIN_VALUE)) * plotWidth;
  };
  const scaleCountY = (value: number) =>
    pad.top + plotHeight - (value / Math.max(histogram.maxCount, 1)) * plotHeight;
  const scalePercentY = (value: number) => pad.top + plotHeight - (value / 100) * plotHeight;
  const xTicks = createTicks(first.binStart, last.binEnd, 4, logX);
  const countTicks = createTicks(0, histogram.maxCount, 3, false);
  const percentTicks = createTicks(0, 100, 3, false);

  return (
    <div className="grid min-h-0 flex-1 grid-rows-2 gap-2">
      <SingleHistogramChart
        title="Before"
        countKey="before"
        cumulativeKey="beforeCumulative"
        barColor="rgba(96,165,250,0.62)"
        lineColor="#93c5fd"
        histogram={histogram}
        showCount={showCount}
        showCumulative={showCumulative}
        width={width}
        height={height}
        pad={pad}
        plotHeight={plotHeight}
        scaleX={scaleX}
        scaleCountY={scaleCountY}
        scalePercentY={scalePercentY}
        xTicks={xTicks}
        countTicks={countTicks}
        percentTicks={percentTicks}
      />
      <SingleHistogramChart
        title="After"
        countKey="after"
        cumulativeKey="afterCumulative"
        barColor="rgba(45,212,191,0.68)"
        lineColor="#f472b6"
        histogram={histogram}
        showCount={showCount}
        showCumulative={showCumulative}
        width={width}
        height={height}
        pad={pad}
        plotHeight={plotHeight}
        scaleX={scaleX}
        scaleCountY={scaleCountY}
        scalePercentY={scalePercentY}
        xTicks={xTicks}
        countTicks={countTicks}
        percentTicks={percentTicks}
      />
    </div>
  );
}

type HistogramCountKey = "before" | "after";
type HistogramCumulativeKey = "beforeCumulative" | "afterCumulative";

type SingleHistogramChartProps = {
  title: string;
  countKey: HistogramCountKey;
  cumulativeKey: HistogramCumulativeKey;
  barColor: string;
  lineColor: string;
  histogram: HistogramData;
  showCount: boolean;
  showCumulative: boolean;
  width: number;
  height: number;
  pad: { top: number; right: number; bottom: number; left: number };
  plotHeight: number;
  scaleX: (value: number) => number;
  scaleCountY: (value: number) => number;
  scalePercentY: (value: number) => number;
  xTicks: number[];
  countTicks: number[];
  percentTicks: number[];
};

function SingleHistogramChart({
  title,
  countKey,
  cumulativeKey,
  barColor,
  lineColor,
  histogram,
  showCount,
  showCumulative,
  width,
  height,
  pad,
  plotHeight,
  scaleX,
  scaleCountY,
  scalePercentY,
  xTicks,
  countTicks,
  percentTicks,
}: SingleHistogramChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    drawHistogramCanvas(canvas, {
      title,
      countKey,
      cumulativeKey,
      barColor,
      lineColor,
      histogram,
      showCount,
      showCumulative,
      width,
      height,
      pad,
      plotHeight,
      scaleX,
      scaleCountY,
      scalePercentY,
      xTicks,
      countTicks,
      percentTicks,
    });
  }, [
    barColor,
    countKey,
    countTicks,
    cumulativeKey,
    height,
    histogram,
    lineColor,
    pad,
    percentTicks,
    plotHeight,
    scaleCountY,
    scalePercentY,
    scaleX,
    showCount,
    showCumulative,
    title,
    width,
    xTicks,
  ]);

  return (
    <div className="min-h-0 rounded border border-slate-200 bg-slate-950 p-2">
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        width={width}
        height={height}
        aria-label={`${title} histogram`}
      />
    </div>
  );
}

type DrawHistogramOptions = SingleHistogramChartProps;

function drawHistogramCanvas(canvas: HTMLCanvasElement, options: DrawHistogramOptions): void {
  const {
    title,
    countKey,
    cumulativeKey,
    barColor,
    lineColor,
    histogram,
    showCount,
    showCumulative,
    width,
    height,
    pad,
    plotHeight,
    scaleX,
    scaleCountY,
    scalePercentY,
    xTicks,
    countTicks,
    percentTicks,
  } = options;
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.floor(width * ratio);
  canvas.height = Math.floor(height * ratio);
  const context = canvas.getContext("2d");
  if (!context) {
    return;
  }

  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);
  context.fillStyle = "#020617";
  context.fillRect(0, 0, width, height);

  drawTitle(context, title, pad.left);
  drawCountTicks(context, countTicks, scaleCountY, width, pad);
  drawXTicks(context, xTicks, scaleX, width, height, pad, plotHeight);
  drawPercentTicks(context, percentTicks, scalePercentY, width, pad);

  if (showCount) {
    drawBars(context, histogram.series, countKey, barColor, scaleX, scaleCountY, pad, plotHeight);
  }
  if (showCumulative) {
    drawCumulativeLine(context, histogram.series, cumulativeKey, lineColor, scaleX, scalePercentY);
  }

  drawAxes(context, width, pad, plotHeight);
  drawAxisLabels(context, width, height, pad, plotHeight);
}

function drawTitle(context: CanvasRenderingContext2D, title: string, x: number): void {
  context.fillStyle = "#e2e8f0";
  context.font = "700 9px ui-sans-serif, system-ui, sans-serif";
  context.textAlign = "left";
  context.textBaseline = "alphabetic";
  context.fillText(title, x, 12);
}

function drawCountTicks(
  context: CanvasRenderingContext2D,
  ticks: number[],
  scaleCountY: (value: number) => number,
  width: number,
  pad: { top: number; right: number; bottom: number; left: number },
): void {
  context.font = "8px ui-sans-serif, system-ui, sans-serif";
  context.textAlign = "right";
  context.textBaseline = "middle";
  for (const tick of ticks) {
    const y = scaleCountY(tick);
    drawDashedLine(context, pad.left, y, width - pad.right, y, "#334155");
    drawLine(context, pad.left - 3, y, pad.left, y, "#e2e8f0");
    context.fillStyle = "#e2e8f0";
    context.fillText(formatTickValue(tick), pad.left - 6, y + 1);
  }
}

function drawXTicks(
  context: CanvasRenderingContext2D,
  ticks: number[],
  scaleX: (value: number) => number,
  width: number,
  height: number,
  pad: { top: number; right: number; bottom: number; left: number },
  plotHeight: number,
): void {
  context.font = "7px ui-sans-serif, system-ui, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "alphabetic";
  for (const tick of ticks) {
    const x = clamp(scaleX(tick), pad.left, width - pad.right);
    drawLine(context, x, pad.top + plotHeight, x, pad.top + plotHeight + 3, "#e2e8f0");
    context.fillStyle = "#e2e8f0";
    context.fillText(formatAxisValue(tick), x, height - 9);
  }
}

function drawPercentTicks(
  context: CanvasRenderingContext2D,
  ticks: number[],
  scalePercentY: (value: number) => number,
  width: number,
  pad: { top: number; right: number; bottom: number; left: number },
): void {
  context.font = "8px ui-sans-serif, system-ui, sans-serif";
  context.textAlign = "left";
  context.textBaseline = "middle";
  for (const tick of ticks) {
    const y = scalePercentY(tick);
    drawLine(context, width - pad.right, y, width - pad.right + 3, y, "#e2e8f0");
    context.fillStyle = "#e2e8f0";
    context.fillText(formatTickValue(tick), width - pad.right + 6, y + 1);
  }
}

function drawBars(
  context: CanvasRenderingContext2D,
  bins: HistogramSeries[],
  countKey: HistogramCountKey,
  color: string,
  scaleX: (value: number) => number,
  scaleCountY: (value: number) => number,
  pad: { top: number; right: number; bottom: number; left: number },
  plotHeight: number,
): void {
  context.fillStyle = color;
  for (const bin of bins) {
    const x0 = scaleX(bin.binStart);
    const x1 = scaleX(bin.binEnd);
    const y = scaleCountY(getCountValue(bin, countKey));
    const barWidth = Math.max(1, x1 - x0);
    context.fillRect(x0, y, barWidth, pad.top + plotHeight - y);
  }
}

function drawCumulativeLine(
  context: CanvasRenderingContext2D,
  bins: HistogramSeries[],
  cumulativeKey: HistogramCumulativeKey,
  color: string,
  scaleX: (value: number) => number,
  scalePercentY: (value: number) => number,
): void {
  context.beginPath();
  bins.forEach((bin, index) => {
    const x = scaleX((bin.binStart + bin.binEnd) / 2);
    const y = scalePercentY(getCumulativeValue(bin, cumulativeKey));
    if (index === 0) {
      context.moveTo(x, y);
    } else {
      context.lineTo(x, y);
    }
  });
  context.strokeStyle = color;
  context.lineWidth = 1.5;
  context.setLineDash([]);
  context.stroke();
}

function drawAxes(
  context: CanvasRenderingContext2D,
  width: number,
  pad: { top: number; right: number; bottom: number; left: number },
  plotHeight: number,
): void {
  drawLine(
    context,
    pad.left,
    pad.top + plotHeight,
    width - pad.right,
    pad.top + plotHeight,
    "#e2e8f0",
  );
  drawLine(context, pad.left, pad.top, pad.left, pad.top + plotHeight, "#e2e8f0");
  drawLine(context, width - pad.right, pad.top, width - pad.right, pad.top + plotHeight, "#e2e8f0");
}

function drawAxisLabels(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  pad: { top: number; right: number; bottom: number; left: number },
  plotHeight: number,
): void {
  context.fillStyle = "#e2e8f0";
  context.font = "8px ui-sans-serif, system-ui, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "alphabetic";
  context.fillText("Ω", pad.left + plotLabelOffset(width, pad), height - 1);

  drawRotatedText(context, "count", 12, pad.top + plotHeight / 2, -Math.PI / 2);
  drawRotatedText(context, "%", width - 10, pad.top + plotHeight / 2, Math.PI / 2);
}

function drawRotatedText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  angle: number,
): void {
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, 0, 0);
  context.restore();
}

function drawLine(
  context: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
): void {
  context.beginPath();
  context.setLineDash([]);
  context.strokeStyle = color;
  context.lineWidth = 1;
  context.moveTo(x0, y0);
  context.lineTo(x1, y1);
  context.stroke();
}

function drawDashedLine(
  context: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
): void {
  context.beginPath();
  context.setLineDash([3, 3]);
  context.strokeStyle = color;
  context.lineWidth = 1;
  context.moveTo(x0, y0);
  context.lineTo(x1, y1);
  context.stroke();
  context.setLineDash([]);
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function getCountValue(bin: HistogramSeries, key: HistogramCountKey): number {
  return key === "before" ? bin.before : bin.after;
}

function getCumulativeValue(bin: HistogramSeries, key: HistogramCumulativeKey): number {
  return key === "beforeCumulative" ? bin.beforeCumulative : bin.afterCumulative;
}

function formatBinWidthInput(value: number): string {
  return value.toExponential(2);
}
