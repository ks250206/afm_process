import { type PointerEvent, type RefObject, useEffect, useRef } from "react";
import { drawMatrix, type Palette } from "../lib/colorMap";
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
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerLeave,
}: CanvasPanelProps) {
  const internalRef = useRef<HTMLCanvasElement>(null);
  const targetRef = canvasRef ?? internalRef;

  useEffect(() => {
    const canvas = targetRef.current;
    if (!canvas || !matrix) {
      return;
    }

    drawMatrix(canvas, matrix, palette);
  }, [matrix, palette, targetRef]);

  return (
    <article className="flex min-h-0 min-w-0 flex-col rounded border border-slate-200 bg-white p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        {editable ? (
          <span className="rounded bg-teal-50 px-2 py-1 text-xs text-teal-700">editable</span>
        ) : null}
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded border border-slate-200 bg-slate-950 p-2">
        {matrix ? (
          <div className="relative aspect-square h-full max-h-full max-w-full">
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
