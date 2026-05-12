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
    <div className="relative min-h-0 rounded border border-slate-200 bg-slate-950 p-2">
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        width={width}
        height={height}
        aria-label={`${title} histogram`}
      />
      <HistogramSvgOverlay
        title={title}
        width={width}
        height={height}
        pad={pad}
        plotHeight={plotHeight}
        xTicks={xTicks}
        countTicks={countTicks}
        percentTicks={percentTicks}
        scaleX={scaleX}
        scaleCountY={scaleCountY}
        scalePercentY={scalePercentY}
      />
    </div>
  );
}

type DrawHistogramOptions = Omit<
  SingleHistogramChartProps,
  "title" | "xTicks" | "countTicks" | "percentTicks"
>;

function drawHistogramCanvas(canvas: HTMLCanvasElement, options: DrawHistogramOptions): void {
  const {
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
  } = options;
  const ratio = clamp(window.devicePixelRatio || 1, 2, 4);
  canvas.width = Math.floor(width * ratio);
  canvas.height = Math.floor(height * ratio);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  const context = canvas.getContext("2d");
  if (!context) {
    return;
  }

  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);
  context.fillStyle = "#020617";
  context.fillRect(0, 0, width, height);

  if (showCount) {
    drawBars(context, histogram.series, countKey, barColor, scaleX, scaleCountY, pad, plotHeight);
  }
  if (showCumulative) {
    drawCumulativeLine(context, histogram.series, cumulativeKey, lineColor, scaleX, scalePercentY);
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

type HistogramSvgOverlayProps = {
  title: string;
  width: number;
  height: number;
  pad: { top: number; right: number; bottom: number; left: number };
  plotHeight: number;
  xTicks: number[];
  countTicks: number[];
  percentTicks: number[];
  scaleX: (value: number) => number;
  scaleCountY: (value: number) => number;
  scalePercentY: (value: number) => number;
};

function HistogramSvgOverlay({
  title,
  width,
  height,
  pad,
  plotHeight,
  xTicks,
  countTicks,
  percentTicks,
  scaleX,
  scaleCountY,
  scalePercentY,
}: HistogramSvgOverlayProps) {
  const plotBottom = pad.top + plotHeight;
  const plotRight = width - pad.right;
  const plotCenterY = pad.top + plotHeight / 2;

  return (
    <svg
      className="pointer-events-none absolute inset-2 h-[calc(100%-1rem)] w-[calc(100%-1rem)]"
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
    >
      <text x={pad.left} y={12} fill="#e2e8f0" fontSize={9} fontWeight={700}>
        {title}
      </text>
      {countTicks.map((tick) => {
        const y = scaleCountY(tick);
        return (
          <g key={`count-${tick}`}>
            <line
              x1={pad.left}
              y1={y}
              x2={plotRight}
              y2={y}
              stroke="#334155"
              strokeDasharray="3 3"
            />
            <line x1={pad.left - 3} y1={y} x2={pad.left} y2={y} stroke="#e2e8f0" />
            <text x={pad.left - 6} y={y + 3} fill="#e2e8f0" fontSize={8} textAnchor="end">
              {formatTickValue(tick)}
            </text>
          </g>
        );
      })}
      {xTicks.map((tick) => {
        const x = clamp(scaleX(tick), pad.left, plotRight);
        return (
          <g key={`x-${tick}`}>
            <line x1={x} y1={plotBottom} x2={x} y2={plotBottom + 3} stroke="#e2e8f0" />
            <text x={x} y={height - 9} fill="#e2e8f0" fontSize={7} textAnchor="middle">
              {formatAxisValue(tick)}
            </text>
          </g>
        );
      })}
      {percentTicks.map((tick) => {
        const y = scalePercentY(tick);
        return (
          <g key={`percent-${tick}`}>
            <line x1={plotRight} y1={y} x2={plotRight + 3} y2={y} stroke="#e2e8f0" />
            <text x={plotRight + 6} y={y + 3} fill="#e2e8f0" fontSize={8}>
              {formatTickValue(tick)}
            </text>
          </g>
        );
      })}
      <line x1={pad.left} y1={plotBottom} x2={plotRight} y2={plotBottom} stroke="#e2e8f0" />
      <line x1={pad.left} y1={pad.top} x2={pad.left} y2={plotBottom} stroke="#e2e8f0" />
      <line x1={plotRight} y1={pad.top} x2={plotRight} y2={plotBottom} stroke="#e2e8f0" />
      <text
        x={pad.left + plotLabelOffset(width, pad)}
        y={height - 1}
        fill="#e2e8f0"
        fontSize={8}
        textAnchor="middle"
      >
        Ω
      </text>
      <text
        x={12}
        y={plotCenterY}
        fill="#e2e8f0"
        fontSize={8}
        textAnchor="middle"
        transform={`rotate(-90 12 ${plotCenterY})`}
      >
        count
      </text>
      <text
        x={width - 10}
        y={plotCenterY}
        fill="#e2e8f0"
        fontSize={8}
        textAnchor="middle"
        transform={`rotate(90 ${width - 10} ${plotCenterY})`}
      >
        %
      </text>
    </svg>
  );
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
