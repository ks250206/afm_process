import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import {
  createTicks,
  createXAxisTicks,
  formatAxisValue,
  formatTickValue,
  plotLabelOffset,
} from "../lib/chartGeometry";
import type { HistogramData, HistogramSeries } from "../lib/histogram";
import {
  normalizeHistogramBinWidth,
  parseHistogramBinWidth,
  parseHistogramPointsPerDecade,
} from "../lib/histogramSettings";
import type { ColorRange } from "../lib/colorMap";
import { NumericTextInput } from "./NumericTextInput";

type HistogramPanelProps = {
  histogram: HistogramData | null;
  isLoading: boolean;
  histogramError: string | null;
  binWidth: number;
  onBinWidthChange: (value: number) => void;
  pointsPerDecade: number;
  onPointsPerDecadeChange: (value: number) => void;
  showCount: boolean;
  onShowCountChange: (value: boolean) => void;
  showCumulative: boolean;
  onShowCumulativeChange: (value: boolean) => void;
  logX: boolean;
  onLogXChange: (value: boolean) => void;
  logCountY: boolean;
  onLogCountYChange: (value: boolean) => void;
  xRange: ColorRange | null;
  onXRangeChange: (range: ColorRange) => void;
  onAutoXRange: () => void;
};

export function HistogramPanel({
  histogram,
  isLoading,
  histogramError,
  binWidth,
  onBinWidthChange,
  pointsPerDecade,
  onPointsPerDecadeChange,
  showCount,
  onShowCountChange,
  showCumulative,
  onShowCumulativeChange,
  logX,
  onLogXChange,
  logCountY,
  onLogCountYChange,
  xRange,
  onXRangeChange,
  onAutoXRange,
}: HistogramPanelProps) {
  const [binInput, setBinInput] = useState(() =>
    formatHistogramBinInput(logX, binWidth, pointsPerDecade),
  );
  const [isEditingBin, setIsEditingBin] = useState(false);

  useEffect(() => {
    if (!isEditingBin) {
      setBinInput(formatHistogramBinInput(logX, binWidth, pointsPerDecade));
    }
  }, [binWidth, isEditingBin, logX, pointsPerDecade]);

  function commitBinInput(): void {
    setIsEditingBin(false);

    if (logX) {
      const next = parseHistogramPointsPerDecade(binInput);
      if (next !== null) {
        onPointsPerDecadeChange(next);
        setBinInput(String(next));
      } else {
        setBinInput(String(pointsPerDecade));
      }
      return;
    }

    const next = parseHistogramBinWidth(binInput);
    const normalized = next === null ? null : normalizeHistogramBinWidth(next);
    if (normalized !== null) {
      onBinWidthChange(normalized);
      setBinInput(formatBinWidthInput(normalized));
      return;
    }

    setBinInput(formatBinWidthInput(binWidth));
  }

  const binLabel = logX ? "Points / decade" : "Bin width";

  return (
    <article className="flex h-full min-h-0 min-w-0 flex-col rounded border border-slate-200 bg-white p-3">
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
          logCountY={logCountY}
          xRange={xRange}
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
      <div className="mt-2 grid gap-2 text-xs xl:grid-cols-[minmax(0,1.35fr)_minmax(12rem,0.65fr)]">
        <div className="grid min-w-0 gap-2 lg:grid-cols-[minmax(0,1fr)_minmax(13rem,0.6fr)]">
          {histogram && xRange ? (
            <HistogramRangeControls
              range={xRange}
              onRangeChange={onXRangeChange}
              onAuto={onAutoXRange}
            />
          ) : null}
          <div className="rounded border border-slate-200 bg-slate-50/70 p-2">
            <label
              className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 text-slate-600"
              htmlFor="histogram-bin-setting"
            >
              <span className="shrink-0 font-medium">{binLabel}</span>
              <NumericTextInput
                id="histogram-bin-setting"
                className="min-w-0 rounded border border-slate-200 bg-white px-2 py-1 text-right tabular-nums"
                inputMode={logX ? "numeric" : "decimal"}
                value={binInput}
                onChange={setBinInput}
                onFocus={() => setIsEditingBin(true)}
                onCommit={commitBinInput}
                onCancel={() => {
                  setIsEditingBin(false);
                  setBinInput(formatHistogramBinInput(logX, binWidth, pointsPerDecade));
                }}
              />
            </label>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded border border-slate-200 bg-slate-50/70 px-2 py-1.5">
          <span className="font-medium text-slate-500">Display</span>
          <label className="flex items-center gap-1.5 text-slate-700">
            <input
              type="checkbox"
              checked={showCount}
              onChange={(event) => onShowCountChange(event.target.checked)}
            />
            Count
          </label>
          <label className="flex items-center gap-1.5 text-slate-700">
            <input
              type="checkbox"
              checked={showCumulative}
              onChange={(event) => onShowCumulativeChange(event.target.checked)}
            />
            Cumulative
          </label>
          <label className="flex items-center gap-1.5 text-slate-700">
            <input
              type="checkbox"
              checked={logX}
              onChange={(event) => onLogXChange(event.target.checked)}
            />
            Log X
          </label>
          <label className="flex items-center gap-1.5 text-slate-700">
            <input
              type="checkbox"
              checked={logCountY}
              onChange={(event) => onLogCountYChange(event.target.checked)}
            />
            Log Y
          </label>
        </div>
      </div>
    </article>
  );
}

function HistogramChart({
  histogram,
  showCount,
  showCumulative,
  logX,
  logCountY,
  xRange,
  isLoading,
}: {
  histogram: HistogramData | null;
  showCount: boolean;
  showCumulative: boolean;
  logX: boolean;
  logCountY: boolean;
  xRange: ColorRange | null;
  isLoading: boolean;
}) {
  const width = 360;
  const height = 128;
  const pad = { top: 24, right: 34, bottom: 28, left: 46 };

  if (!histogram || histogram.series.length === 0) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center rounded border border-slate-200 bg-slate-950 text-sm text-slate-400">
        {isLoading ? "Calculating..." : "No histogram data"}
      </div>
    );
  }

  const first = histogram.series[0];
  const last = histogram.series[histogram.series.length - 1];
  const visibleXRange = resolveHistogramRange(xRange, first.binStart, last.binEnd, logX);
  const xTicks = createXAxisTicks(visibleXRange.min, visibleXRange.max, logX);
  const beforeCountTicks = createCountTicks(histogram.beforeMaxCount, logCountY);
  const afterCountTicks = createCountTicks(histogram.afterMaxCount, logCountY);
  const percentTicks = [25, 50, 75, 100];

  return (
    <div className="grid min-h-0 flex-1 grid-cols-2 gap-2">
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
        countMax={histogram.beforeMaxCount}
        logX={logX}
        logCountY={logCountY}
        xRange={visibleXRange}
        xTicks={xTicks}
        countTicks={beforeCountTicks}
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
        countMax={histogram.afterMaxCount}
        logX={logX}
        logCountY={logCountY}
        xRange={visibleXRange}
        xTicks={xTicks}
        countTicks={afterCountTicks}
        percentTicks={percentTicks}
      />
    </div>
  );
}

function HistogramRangeControls({
  range,
  onRangeChange,
  onAuto,
}: {
  range: ColorRange;
  onRangeChange: (range: ColorRange) => void;
  onAuto: () => void;
}) {
  const id = useId();
  const [minInput, setMinInput] = useState(() => formatRangeInput(range.min));
  const [maxInput, setMaxInput] = useState(() => formatRangeInput(range.max));

  useEffect(() => {
    setMinInput(formatRangeInput(range.min));
    setMaxInput(formatRangeInput(range.max));
  }, [range.max, range.min]);

  function commitRange(): void {
    const min = Number(minInput);
    const max = Number(maxInput);
    if (Number.isFinite(min) && Number.isFinite(max) && min < max) {
      onRangeChange({ min, max });
      return;
    }

    setMinInput(formatRangeInput(range.min));
    setMaxInput(formatRangeInput(range.max));
  }

  return (
    <div className="rounded border border-slate-200 bg-slate-50/70 p-2">
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto_minmax(0,1fr)_auto] items-center gap-1.5">
        <span className="font-medium text-slate-500">Range</span>
        <NumericTextInput
          id={`${id}-min`}
          className="min-w-0 rounded border border-slate-200 bg-white px-1.5 py-1 text-right tabular-nums"
          inputMode="decimal"
          value={minInput}
          ariaLabel="Histogram range minimum"
          onChange={setMinInput}
          onCommit={commitRange}
          onCancel={() => {
            setMinInput(formatRangeInput(range.min));
            setMaxInput(formatRangeInput(range.max));
          }}
        />
        <span className="text-slate-400">to</span>
        <NumericTextInput
          id={`${id}-max`}
          className="min-w-0 rounded border border-slate-200 bg-white px-1.5 py-1 text-right tabular-nums"
          inputMode="decimal"
          value={maxInput}
          ariaLabel="Histogram range maximum"
          onChange={setMaxInput}
          onCommit={commitRange}
          onCancel={() => {
            setMinInput(formatRangeInput(range.min));
            setMaxInput(formatRangeInput(range.max));
          }}
        />
        <button
          className="rounded border border-slate-200 bg-white px-2 py-1 text-slate-600 hover:bg-slate-50"
          type="button"
          onClick={onAuto}
        >
          Auto
        </button>
      </div>
      <label className="sr-only" htmlFor={`${id}-min`}>
        Min
      </label>
      <label className="sr-only" htmlFor={`${id}-max`}>
        Max
      </label>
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
  countMax: number;
  logX: boolean;
  logCountY: boolean;
  xRange: ColorRange;
  xTicks: number[];
  countTicks: number[];
  percentTicks: number[];
};

type ChartGeometry = {
  plotHeight: number;
  scaleX: (value: number) => number;
  scaleCountY: (value: number) => number;
  scalePercentY: (value: number) => number;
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
  countMax,
  logX,
  logCountY,
  xRange,
  xTicks,
  countTicks,
  percentTicks,
}: SingleHistogramChartProps) {
  const slotRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [frameSize, setFrameSize] = useState({ width, height });
  const [size, setSize] = useState({ width, height });

  useLayoutEffect(() => {
    const slot = slotRef.current;
    if (!slot) {
      return;
    }
    const slotElement = slot;

    function updateFrameSize(): void {
      const rect = slotElement.getBoundingClientRect();
      const nextWidth = Math.floor(Math.min(rect.width, rect.height * (4 / 3)));
      const nextHeight = Math.floor(nextWidth * 0.75);
      setFrameSize({
        height: Math.max(nextHeight, 1),
        width: Math.max(nextWidth, 1),
      });
    }

    updateFrameSize();
    const observer = new ResizeObserver(updateFrameSize);
    observer.observe(slotElement);
    window.addEventListener("resize", updateFrameSize);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateFrameSize);
    };
  }, []);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    function updateSize(): void {
      const rect = container?.getBoundingClientRect();
      if (!rect) {
        return;
      }
      setSize({
        width: Math.max(rect.width, 1),
        height: Math.max(rect.height, 1),
      });
    }

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(container);
    window.addEventListener("resize", updateSize);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateSize);
    };
  }, []);

  const geometry = createChartGeometry(
    countMax,
    logX,
    logCountY,
    xRange,
    size.width,
    size.height,
    pad,
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const draw = () =>
      drawHistogramCanvas(canvas, {
        countKey,
        cumulativeKey,
        barColor,
        lineColor,
        histogram,
        showCount,
        showCumulative,
        width: size.width,
        height: size.height,
        pad,
        plotHeight: geometry.plotHeight,
        scaleX: geometry.scaleX,
        scaleCountY: geometry.scaleCountY,
        scalePercentY: geometry.scalePercentY,
      });

    draw();
    return undefined;
  }, [
    barColor,
    countKey,
    cumulativeKey,
    geometry.plotHeight,
    geometry.scaleCountY,
    geometry.scalePercentY,
    geometry.scaleX,
    histogram,
    lineColor,
    logCountY,
    pad,
    showCount,
    showCumulative,
    size.height,
    size.width,
  ]);

  return (
    <div ref={slotRef} className="flex min-h-0 items-center justify-center overflow-hidden">
      <div
        className="relative overflow-hidden rounded border border-slate-200 bg-slate-950 p-2"
        style={{ height: frameSize.height, width: frameSize.width }}
      >
        <div ref={containerRef} className="relative h-full w-full">
          <canvas
            ref={canvasRef}
            className="absolute inset-0 block h-full w-full"
            aria-label={`${title} histogram`}
          />
          <HistogramSvgOverlay
            title={title}
            width={size.width}
            height={size.height}
            pad={pad}
            plotHeight={geometry.plotHeight}
            xTicks={xTicks}
            countTicks={countTicks}
            percentTicks={percentTicks}
            logX={logX}
            logCountY={logCountY}
            scaleX={geometry.scaleX}
            scaleCountY={geometry.scaleCountY}
            scalePercentY={geometry.scalePercentY}
          />
        </div>
      </div>
    </div>
  );
}

type DrawHistogramOptions = {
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
};

function createChartGeometry(
  countMax: number,
  logX: boolean,
  logCountY: boolean,
  xRange: ColorRange,
  width: number,
  height: number,
  pad: { top: number; right: number; bottom: number; left: number },
): ChartGeometry {
  const plotWidth = Math.max(width - pad.left - pad.right, 1);
  const plotHeight = Math.max(height - pad.top - pad.bottom, 1);
  const minX = logX ? Math.log10(Math.max(xRange.min, Number.MIN_VALUE)) : xRange.min;
  const maxX = logX ? Math.log10(Math.max(xRange.max, Number.MIN_VALUE)) : xRange.max;
  const xSpan = Math.max(maxX - minX, Number.MIN_VALUE);

  const scaleX = (value: number) => {
    const xValue = logX ? Math.log10(Math.max(value, Number.MIN_VALUE)) : value;
    return pad.left + ((xValue - minX) / xSpan) * plotWidth;
  };
  const scaleCountY = logCountY
    ? (value: number) => {
        if (value <= 0) {
          return pad.top + plotHeight;
        }

        const logMax = Math.log10(Math.max(countMax, 1));
        if (logMax <= 0) {
          return pad.top;
        }

        return pad.top + plotHeight - (Math.log10(Math.max(value, 1)) / logMax) * plotHeight;
      }
    : (value: number) => pad.top + plotHeight - (value / Math.max(countMax, 1)) * plotHeight;
  const scalePercentY = (value: number) => pad.top + plotHeight - (value / 100) * plotHeight;

  return {
    plotHeight,
    scaleX,
    scaleCountY,
    scalePercentY,
  };
}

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
  const ratio = clamp((window.devicePixelRatio || 1) * 2, 3, 6);
  canvas.width = Math.floor(width * ratio);
  canvas.height = Math.floor(height * ratio);
  const context = canvas.getContext("2d");
  if (!context) {
    return;
  }

  context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  context.clearRect(0, 0, width, height);
  context.fillStyle = "#020617";
  context.fillRect(0, 0, width, height);
  context.save();
  context.beginPath();
  context.rect(pad.left, pad.top, width - pad.left - pad.right, plotHeight);
  context.clip();

  if (showCount) {
    drawBars(context, histogram.series, countKey, barColor, scaleX, scaleCountY, pad, plotHeight);
  }
  if (showCumulative) {
    drawCumulativeLine(context, histogram.series, cumulativeKey, lineColor, scaleX, scalePercentY);
  }
  context.restore();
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
  logX: boolean;
  logCountY: boolean;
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
  logX,
  logCountY,
  scaleX,
  scaleCountY,
  scalePercentY,
}: HistogramSvgOverlayProps) {
  const plotBottom = pad.top + plotHeight;
  const plotRight = width - pad.right;
  const plotCenterY = pad.top + plotHeight / 2;

  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
    >
      <text x={pad.left} y={14} fill="#e2e8f0" fontSize={11} fontWeight={700}>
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
            <CountTickLabel x={pad.left - 6} y={y + 3.5} value={tick} logCountY={logCountY} />
          </g>
        );
      })}
      {xTicks.map((tick) => {
        const x = clamp(scaleX(tick), pad.left, plotRight);
        return (
          <g key={`x-${tick}`}>
            <line x1={x} y1={plotBottom} x2={x} y2={plotBottom + 3} stroke="#e2e8f0" />
            <XAxisTickLabel x={x} y={height - 8} value={tick} logX={logX} />
          </g>
        );
      })}
      {percentTicks.map((tick) => {
        const y = scalePercentY(tick);
        return (
          <g key={`percent-${tick}`}>
            <line x1={plotRight} y1={y} x2={plotRight + 3} y2={y} stroke="#e2e8f0" />
            <text x={plotRight + 6} y={y + 3.5} fill="#e2e8f0" fontSize={9}>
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
        fontSize={9}
        textAnchor="middle"
      >
        Ω
      </text>
      <text
        x={12}
        y={plotCenterY}
        fill="#e2e8f0"
        fontSize={9}
        textAnchor="middle"
        transform={`rotate(-90 12 ${plotCenterY})`}
      >
        count
      </text>
      <text
        x={width - 10}
        y={plotCenterY}
        fill="#e2e8f0"
        fontSize={9}
        textAnchor="middle"
        transform={`rotate(90 ${width - 10} ${plotCenterY})`}
      >
        %
      </text>
    </svg>
  );
}

function CountTickLabel({
  x,
  y,
  value,
  logCountY,
}: {
  x: number;
  y: number;
  value: number;
  logCountY: boolean;
}) {
  if (!logCountY || value <= 0) {
    return (
      <text x={x} y={y} fill="#e2e8f0" fontSize={9} textAnchor="end">
        {formatTickValue(value)}
      </text>
    );
  }

  const exponent = Math.round(Math.log10(value));
  return (
    <text x={x} y={y} fill="#e2e8f0" fontSize={9} textAnchor="end">
      10
      <tspan dy="-0.45em" fontSize={7}>
        {exponent}
      </tspan>
    </text>
  );
}

function XAxisTickLabel({
  x,
  y,
  value,
  logX,
}: {
  x: number;
  y: number;
  value: number;
  logX: boolean;
}) {
  if (!logX) {
    return (
      <text x={x} y={y} fill="#e2e8f0" fontSize={8} textAnchor="middle">
        {formatAxisValue(value)}
      </text>
    );
  }

  const exponent = Math.round(Math.log10(value));
  return (
    <text x={x} y={y} fill="#e2e8f0" fontSize={9} textAnchor="middle">
      10
      <tspan dy="-0.45em" fontSize={7}>
        {exponent}
      </tspan>
    </text>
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

function formatHistogramBinInput(logX: boolean, binWidth: number, pointsPerDecade: number): string {
  return logX ? String(pointsPerDecade) : formatBinWidthInput(binWidth);
}

function formatRangeInput(value: number): string {
  return Number.isFinite(value) ? value.toExponential(3) : "";
}

function formatBinWidthInput(value: number): string {
  return value.toExponential(2);
}
