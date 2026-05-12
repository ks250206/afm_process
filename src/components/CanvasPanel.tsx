import {
  type PointerEvent,
  type RefObject,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { drawMatrix, type ColorRange, type ColorScale, type Palette } from "../lib/colorMap";
import { getHandlePoints, getMaskColors, getRegionLabel } from "../lib/maskGeometry";
import { normalizeRect } from "../lib/masks";
import type { MaskMode, MaskRegion, Matrix, Rect } from "../lib/types";

type CanvasPanelProps = {
  title: string;
  matrix: Matrix | null;
  palette: Palette;
  regions?: MaskRegion[];
  activeMode?: MaskMode;
  selectedRegionId?: string | null;
  dragPreview?: Rect | null;
  canvasRef?: RefObject<HTMLCanvasElement | null>;
  editable?: boolean;
  colorRange?: ColorRange | null;
  colorScale?: ColorScale;
  onColorRangeChange?: (range: ColorRange) => void;
  onColorScaleChange?: (scale: ColorScale) => void;
  onAutoColorRange?: () => void;
  onPointerDown?: (event: PointerEvent<HTMLCanvasElement>) => void;
  onPointerMove?: (event: PointerEvent<HTMLCanvasElement>) => void;
  onPointerUp?: (event: PointerEvent<HTMLCanvasElement>) => void;
  onPointerLeave?: () => void;
};

export function CanvasPanel({
  title,
  matrix,
  palette,
  regions = [],
  activeMode,
  selectedRegionId,
  dragPreview,
  canvasRef,
  editable = false,
  colorRange,
  colorScale = "linear",
  onColorRangeChange,
  onColorScaleChange,
  onAutoColorRange,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerLeave,
}: CanvasPanelProps) {
  const internalRef = useRef<HTMLCanvasElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const targetRef = canvasRef ?? internalRef;
  const [displaySize, setDisplaySize] = useState({ height: 0, width: 0 });

  useEffect(() => {
    const canvas = targetRef.current;
    if (!canvas || !matrix) {
      return;
    }

    drawMatrix(canvas, matrix, palette, { range: colorRange, scale: colorScale });
  }, [colorRange, colorScale, matrix, palette, targetRef]);

  const canEditColor = Boolean(
    matrix && colorRange && onColorRangeChange && onColorScaleChange && onAutoColorRange,
  );
  const matrixRows = matrix?.length ?? 1;
  const matrixCols = matrix?.[0]?.length ?? 1;

  useLayoutEffect(() => {
    const viewportElement = viewportRef.current;
    if (!viewportElement || !matrix) {
      setDisplaySize({ height: 0, width: 0 });
      return;
    }
    const viewport = viewportElement;

    function updateDisplaySize(): void {
      const rect = viewport.getBoundingClientRect();
      const style = window.getComputedStyle(viewport);
      const availableWidth =
        rect.width - Number.parseFloat(style.paddingLeft) - Number.parseFloat(style.paddingRight);
      const availableHeight =
        rect.height - Number.parseFloat(style.paddingTop) - Number.parseFloat(style.paddingBottom);
      const ratio = matrixCols / matrixRows;
      const width = Math.min(availableWidth, availableHeight * ratio);
      const height = width / ratio;
      setDisplaySize({
        height: Math.max(height, 1),
        width: Math.max(width, 1),
      });
    }

    updateDisplaySize();
    const observer = new ResizeObserver(updateDisplaySize);
    observer.observe(viewport);
    window.addEventListener("resize", updateDisplaySize);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateDisplaySize);
    };
  }, [matrix, matrixCols, matrixRows]);

  return (
    <article className="flex min-h-0 min-w-0 flex-col rounded border border-slate-200 bg-white p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        {editable ? (
          <span className="rounded bg-teal-50 px-2 py-1 text-xs text-teal-700">editable</span>
        ) : null}
      </div>
      {canEditColor ? (
        <ColorControls
          range={colorRange ?? { min: 0, max: 0 }}
          scale={colorScale}
          onRangeChange={onColorRangeChange ?? (() => undefined)}
          onScaleChange={onColorScaleChange ?? (() => undefined)}
          onAuto={onAutoColorRange ?? (() => undefined)}
        />
      ) : null}
      <div
        ref={viewportRef}
        className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded border border-slate-200 bg-slate-950 p-2"
      >
        {matrix ? (
          <div
            className="relative"
            style={{
              height: displaySize.height,
              width: displaySize.width,
            }}
          >
            <canvas
              ref={targetRef}
              className="block h-full w-full touch-none image-rendering-pixelated"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerLeave={onPointerLeave}
            />
            <MaskOverlay
              matrix={matrix}
              regions={regions}
              activeMode={activeMode}
              selectedRegionId={selectedRegionId}
              dragPreview={dragPreview}
            />
          </div>
        ) : (
          <p className="text-sm text-slate-400">No data</p>
        )}
      </div>
    </article>
  );
}

function ColorControls({
  range,
  scale,
  onRangeChange,
  onScaleChange,
  onAuto,
}: {
  range: ColorRange;
  scale: ColorScale;
  onRangeChange: (range: ColorRange) => void;
  onScaleChange: (scale: ColorScale) => void;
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
    <div className="mb-2 grid grid-cols-[auto_minmax(0,1fr)_auto_minmax(0,1fr)_auto_auto] items-center gap-1.5 text-xs">
      <label className="text-slate-500" htmlFor={`${id}-min`}>
        Min
      </label>
      <input
        id={`${id}-min`}
        className="min-w-0 rounded border border-slate-200 px-1.5 py-1 text-right tabular-nums"
        type="text"
        inputMode="decimal"
        value={minInput}
        onChange={(event) => setMinInput(event.target.value)}
        onBlur={commitRange}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.currentTarget.blur();
          } else if (event.key === "Escape") {
            setMinInput(formatRangeInput(range.min));
            setMaxInput(formatRangeInput(range.max));
            event.currentTarget.blur();
          }
        }}
      />
      <label className="text-slate-500" htmlFor={`${id}-max`}>
        Max
      </label>
      <input
        id={`${id}-max`}
        className="min-w-0 rounded border border-slate-200 px-1.5 py-1 text-right tabular-nums"
        type="text"
        inputMode="decimal"
        value={maxInput}
        onChange={(event) => setMaxInput(event.target.value)}
        onBlur={commitRange}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.currentTarget.blur();
          } else if (event.key === "Escape") {
            setMinInput(formatRangeInput(range.min));
            setMaxInput(formatRangeInput(range.max));
            event.currentTarget.blur();
          }
        }}
      />
      <label className="flex items-center gap-1 text-slate-600">
        <input
          type="checkbox"
          checked={scale === "log"}
          onChange={(event) => onScaleChange(event.target.checked ? "log" : "linear")}
        />
        Log
      </label>
      <button
        className="rounded border border-slate-200 px-2 py-1 text-slate-600 hover:bg-slate-50"
        type="button"
        onClick={onAuto}
      >
        Auto
      </button>
    </div>
  );
}

function formatRangeInput(value: number): string {
  return Number.isFinite(value) ? value.toExponential(3) : "";
}

type MaskOverlayProps = {
  matrix: Matrix;
  regions: MaskRegion[];
  activeMode?: MaskMode;
  selectedRegionId?: string | null;
  dragPreview?: Rect | null;
};

function MaskOverlay({
  matrix,
  regions,
  activeMode,
  selectedRegionId,
  dragPreview,
}: MaskOverlayProps) {
  const rows = matrix.length;
  const cols = matrix[0]?.length ?? 0;

  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox={`0 0 ${cols} ${rows}`}
      aria-hidden="true"
    >
      {regions.map((region) => (
        <MaskRegionOverlay
          key={region.id}
          region={region}
          regions={regions}
          active={region.mode === activeMode}
          selected={region.id === selectedRegionId}
        />
      ))}
      {dragPreview ? <PreviewOverlay rect={dragPreview} mode={activeMode ?? "correction"} /> : null}
    </svg>
  );
}

type MaskRegionOverlayProps = {
  region: MaskRegion;
  regions: MaskRegion[];
  active: boolean;
  selected: boolean;
};

function MaskRegionOverlay({ region, regions, active, selected }: MaskRegionOverlayProps) {
  const rect = normalizeRect(region.rect);
  const colors = getMaskColors(region.mode, active, selected);
  const label = getRegionLabel(region, regions);
  const labelX = Math.max(rect.x1 - 2, 1);
  const labelY = Math.max(rect.y0 + 6, 6);

  return (
    <g>
      <rect
        x={rect.x0}
        y={rect.y0}
        width={rect.x1 - rect.x0}
        height={rect.y1 - rect.y0}
        fill={colors.fill}
        stroke={colors.stroke}
        strokeWidth={selected ? 2 : active ? 1.4 : 1}
        vectorEffect="non-scaling-stroke"
      />
      <text
        x={labelX}
        y={labelY}
        fill={colors.stroke}
        fontFamily="ui-sans-serif, system-ui, sans-serif"
        fontSize={5}
        fontWeight={800}
        textAnchor="end"
      >
        {label}
      </text>
      {selected
        ? getHandlePoints(rect).map((point) => (
            <rect
              key={point.handle}
              x={point.x - 1.4}
              y={point.y - 1.4}
              width={2.8}
              height={2.8}
              fill="white"
              stroke={colors.stroke}
              strokeWidth={0.8}
              vectorEffect="non-scaling-stroke"
            />
          ))
        : null}
    </g>
  );
}

function PreviewOverlay({ rect, mode }: { rect: Rect; mode: MaskMode }) {
  const normalized = normalizeRect(rect);
  const colors = getMaskColors(mode, true, false);
  return (
    <rect
      x={normalized.x0}
      y={normalized.y0}
      width={normalized.x1 - normalized.x0}
      height={normalized.y1 - normalized.y0}
      fill={colors.fill}
      stroke={colors.stroke}
      strokeWidth={1.5}
      vectorEffect="non-scaling-stroke"
    />
  );
}
