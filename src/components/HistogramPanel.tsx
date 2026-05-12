import { useEffect, useState } from "react";
import {
  createLinePath,
  createTicks,
  formatAxisValue,
  formatTickValue,
  plotLabelOffset,
} from "../lib/chartGeometry";
import type { HistogramData, HistogramSeries } from "../lib/histogram";

type HistogramPanelProps = {
  histogram: HistogramData | null;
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
  binWidth,
  onBinWidthChange,
  showCount,
  onShowCountChange,
  showCumulative,
  onShowCumulativeChange,
  logX,
  onLogXChange,
}: HistogramPanelProps) {
  const [binWidthInput, setBinWidthInput] = useState(() => binWidth.toExponential(2));

  useEffect(() => {
    setBinWidthInput(binWidth.toExponential(2));
  }, [binWidth]);

  function commitBinWidth(): void {
    const next = Number(binWidthInput);
    if (Number.isFinite(next) && (logX ? next > 1 : next > 0)) {
      onBinWidthChange(next);
    } else {
      setBinWidthInput(binWidth.toExponential(2));
    }
  }

  return (
    <article className="flex min-h-0 min-w-0 flex-col rounded border border-slate-200 bg-white p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900">Histogram</h3>
        <span className="text-xs text-slate-500">before / after</span>
      </div>
      <HistogramChart
        histogram={histogram}
        showCount={showCount}
        showCumulative={showCumulative}
        logX={logX}
      />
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
}: {
  histogram: HistogramData | null;
  showCount: boolean;
  showCumulative: boolean;
  logX: boolean;
}) {
  const width = 360;
  const height = 128;
  const pad = { top: 24, right: 34, bottom: 28, left: 46 };
  const plotWidth = width - pad.left - pad.right;
  const plotHeight = height - pad.top - pad.bottom;

  if (!histogram || histogram.series.length === 0) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center rounded border border-slate-200 bg-slate-950 text-sm text-slate-400">
        No histogram data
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
  const path = createLinePath(
    histogram.series,
    (bin) => scaleX((bin.binStart + bin.binEnd) / 2),
    (bin) => scalePercentY(getCumulativeValue(bin, cumulativeKey)),
  );

  return (
    <div className="min-h-0 rounded border border-slate-200 bg-slate-950 p-2">
      <svg
        className="h-full w-full"
        viewBox={`0 0 ${width} ${height}`}
        aria-label={`${title} histogram`}
      >
        <rect x={0} y={0} width={width} height={height} fill="#020617" />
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
                x2={width - pad.right}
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
          const x = scaleX(tick);
          return (
            <g key={`x-${tick}`}>
              <line
                x1={x}
                y1={pad.top + plotHeight}
                x2={x}
                y2={pad.top + plotHeight + 3}
                stroke="#e2e8f0"
              />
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
              <line
                x1={width - pad.right}
                y1={y}
                x2={width - pad.right + 3}
                y2={y}
                stroke="#e2e8f0"
              />
              <text x={width - pad.right + 6} y={y + 3} fill="#e2e8f0" fontSize={8}>
                {formatTickValue(tick)}
              </text>
            </g>
          );
        })}
        {showCount
          ? histogram.series.map((bin) => {
              const x0 = scaleX(bin.binStart);
              const x1 = scaleX(bin.binEnd);
              const barWidth = Math.max(1, x1 - x0);
              const y = scaleCountY(getCountValue(bin, countKey));
              return (
                <rect
                  key={`${title}-${bin.binStart}-${bin.binEnd}`}
                  x={x0}
                  y={y}
                  width={barWidth}
                  height={pad.top + plotHeight - y}
                  fill={barColor}
                />
              );
            })
          : null}
        {showCumulative ? <path d={path} fill="none" stroke={lineColor} strokeWidth={1.5} /> : null}
        <line
          x1={pad.left}
          y1={pad.top + plotHeight}
          x2={width - pad.right}
          y2={pad.top + plotHeight}
          stroke="#e2e8f0"
        />
        <line x1={pad.left} y1={pad.top} x2={pad.left} y2={pad.top + plotHeight} stroke="#e2e8f0" />
        <line
          x1={width - pad.right}
          y1={pad.top}
          x2={width - pad.right}
          y2={pad.top + plotHeight}
          stroke="#e2e8f0"
        />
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
          y={pad.top + plotHeight / 2}
          fill="#e2e8f0"
          fontSize={8}
          textAnchor="middle"
          transform={`rotate(-90 12 ${pad.top + plotHeight / 2})`}
        >
          count
        </text>
        <text
          x={width - 10}
          y={pad.top + plotHeight / 2}
          fill="#e2e8f0"
          fontSize={8}
          textAnchor="middle"
          transform={`rotate(90 ${width - 10} ${pad.top + plotHeight / 2})`}
        >
          %
        </text>
      </svg>
    </div>
  );
}

function getCountValue(bin: HistogramSeries, key: HistogramCountKey): number {
  return key === "before" ? bin.before : bin.after;
}

function getCumulativeValue(bin: HistogramSeries, key: HistogramCumulativeKey): number {
  return key === "beforeCumulative" ? bin.beforeCumulative : bin.afterCumulative;
}
