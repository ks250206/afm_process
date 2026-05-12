import type { ChangeEvent, ReactNode } from "react";
import type { ImageStats, MaskMode } from "../lib/types";

const sidebarButtonClass =
  "rounded border border-slate-200 bg-white px-3 py-2 text-xs font-medium leading-tight text-slate-700 hover:bg-slate-50 disabled:opacity-50";
const exportButtonClass =
  "rounded border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium leading-tight text-slate-700 hover:bg-slate-50 disabled:text-slate-400 disabled:opacity-60";

type SidebarProps = {
  stats: ImageStats | null;
  csvFileName: string | null;
  maskMode: MaskMode;
  selectedLabel: string | null;
  hasImage: boolean;
  hasSelectedRegion: boolean;
  hasProcessedImage: boolean;
  hasCsvDocument: boolean;
  hasHistogram: boolean;
  historyLength: number;
  correctionCount: number;
  refCount: number;
  correctionRegionCount: number;
  refRegionCount: number;
  onCsvUpload: (event: ChangeEvent<HTMLInputElement>) => void;
  onMaskUpload: (event: ChangeEvent<HTMLInputElement>) => void;
  onMaskModeChange: (mode: MaskMode) => void;
  onUndo: () => void;
  onClearActiveMask: () => void;
  onDeleteSelected: () => void;
  onDownloadMask: (mode: MaskMode) => void;
  onDownloadPng: () => void;
  onDownloadHitachiCsv: () => void;
  onDownloadHistogramCsv: () => void;
  onDownloadHistogramPngs: () => void;
  onDownloadScreenHtml: () => void;
  onDownloadReportHtml: () => void;
};

export function Sidebar({
  stats,
  csvFileName,
  maskMode,
  selectedLabel,
  hasImage,
  hasSelectedRegion,
  hasProcessedImage,
  hasCsvDocument,
  hasHistogram,
  historyLength,
  correctionCount,
  refCount,
  correctionRegionCount,
  refRegionCount,
  onCsvUpload,
  onMaskUpload,
  onMaskModeChange,
  onUndo,
  onClearActiveMask,
  onDeleteSelected,
  onDownloadMask,
  onDownloadPng,
  onDownloadHitachiCsv,
  onDownloadHistogramCsv,
  onDownloadHistogramPngs,
  onDownloadScreenHtml,
  onDownloadReportHtml,
}: SidebarProps) {
  return (
    <aside className="flex h-screen flex-col gap-4 overflow-auto border-r border-slate-200 bg-white px-4 py-4">
      <div className="border-b border-slate-100 pb-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">AFM5300E</p>
        <h1 className="text-2xl font-semibold text-slate-950">afmProcess</h1>
      </div>

      <section className="flex flex-col gap-3">
        <PanelTitle title="Files" />
        <label className={sidebarButtonClass}>
          Load AFM CSV
          <input className="sr-only" type="file" accept=".csv,text/csv" onChange={onCsvUpload} />
        </label>
        <label className={sidebarButtonClass}>
          Import mask
          <input
            className="sr-only"
            type="file"
            accept=".json,application/json"
            onChange={onMaskUpload}
          />
        </label>
      </section>

      <section className="flex flex-col gap-3">
        <PanelTitle title="Mask" />
        <div className="grid grid-cols-2 gap-2">
          <button
            className={maskModeButtonClass("ref", maskMode === "ref")}
            type="button"
            onClick={() => onMaskModeChange("ref")}
          >
            Reference
          </button>
          <button
            className={maskModeButtonClass("correction", maskMode === "correction")}
            type="button"
            onClick={() => onMaskModeChange("correction")}
          >
            Correction
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            className={sidebarButtonClass}
            type="button"
            onClick={onUndo}
            disabled={historyLength === 0}
          >
            Undo
          </button>
          <button
            className={sidebarButtonClass}
            type="button"
            onClick={onClearActiveMask}
            disabled={!hasImage}
          >
            Clear
          </button>
        </div>
        <button
          className={sidebarButtonClass}
          type="button"
          onClick={onDeleteSelected}
          disabled={!hasSelectedRegion}
        >
          Delete selected
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button
            className={maskActionClass("ref")}
            type="button"
            onClick={() => onDownloadMask("ref")}
          >
            Save ref
          </button>
          <button
            className={maskActionClass("correction")}
            type="button"
            onClick={() => onDownloadMask("correction")}
          >
            Save cor
          </button>
        </div>
        <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Selected</p>
          <p className="mt-1 text-slate-800">{selectedLabel ?? "None"}</p>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <PanelTitle title="Export" />
        <ExportGroup title="After">
          <button
            className={exportButtonClass}
            type="button"
            onClick={onDownloadPng}
            disabled={!hasProcessedImage}
          >
            After PNG
          </button>
          <button
            className={exportButtonClass}
            type="button"
            onClick={onDownloadHitachiCsv}
            disabled={!hasProcessedImage || !hasCsvDocument}
          >
            AFM CSV
          </button>
        </ExportGroup>
        <ExportGroup title="Histogram">
          <button
            className={exportButtonClass}
            type="button"
            onClick={onDownloadHistogramCsv}
            disabled={!hasHistogram}
          >
            CSV
          </button>
          <button
            className={exportButtonClass}
            type="button"
            onClick={onDownloadHistogramPngs}
            disabled={!hasHistogram}
          >
            PNGs
          </button>
        </ExportGroup>
        <ExportGroup title="HTML">
          <button
            className={exportButtonClass}
            type="button"
            onClick={onDownloadScreenHtml}
            disabled={!hasImage}
          >
            Screen
          </button>
          <button
            className={exportButtonClass}
            type="button"
            onClick={onDownloadReportHtml}
            disabled={!hasImage}
          >
            Report
          </button>
        </ExportGroup>
      </section>

      <section className="flex flex-col gap-3">
        <PanelTitle title="Status" />
        <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 text-sm">
          <dt className="text-slate-500">File</dt>
          <dd className="max-w-[9rem] truncate text-right" title={csvFileName ?? undefined}>
            {csvFileName ?? "-"}
          </dd>
          <dt className="text-slate-500">Shape</dt>
          <dd>{stats ? `${stats.rows} x ${stats.cols}` : "-"}</dd>
          <dt className="text-slate-500">Min</dt>
          <dd>{stats ? stats.min.toExponential(3) : "-"}</dd>
          <dt className="text-slate-500">Max</dt>
          <dd>{stats ? stats.max.toExponential(3) : "-"}</dd>
          <dt className="text-slate-500">Correction px</dt>
          <dd>{correctionCount}</dd>
          <dt className="text-slate-500">Reference px</dt>
          <dd>{refCount}</dd>
          <dt className="text-slate-500">Correction masks</dt>
          <dd>{correctionRegionCount}</dd>
          <dt className="text-slate-500">Reference masks</dt>
          <dd>{refRegionCount}</dd>
        </dl>
      </section>
    </aside>
  );
}

function PanelTitle({ title }: { title: string }) {
  return (
    <h2 className="border-t border-slate-100 pt-3 text-base font-semibold text-slate-950 first:border-t-0 first:pt-0">
      {title}
    </h2>
  );
}

function ExportGroup({
  title,
  columns = 2,
  children,
}: {
  title: string;
  columns?: 1 | 2;
  children: ReactNode;
}) {
  return (
    <div>
      <p className="mb-1.5 text-sm font-semibold uppercase tracking-wide text-slate-500">{title}</p>
      <div className={columns === 2 ? "grid grid-cols-2 gap-2" : "grid gap-2"}>{children}</div>
    </div>
  );
}

function maskModeButtonClass(mode: MaskMode, active: boolean): string {
  const base = "rounded border px-3 py-2 text-xs font-medium leading-tight disabled:opacity-50";
  if (mode === "ref") {
    return active
      ? `${base} border-blue-800 bg-blue-800 text-white`
      : `${base} border-blue-300 bg-white text-blue-900 hover:bg-blue-50`;
  }

  return active
    ? `${base} border-emerald-800 bg-emerald-800 text-white`
    : `${base} border-emerald-300 bg-white text-emerald-900 hover:bg-emerald-50`;
}

function maskActionClass(mode: MaskMode): string {
  const color =
    mode === "ref"
      ? "border-blue-300 text-blue-900 hover:bg-blue-50"
      : "border-emerald-300 text-emerald-900 hover:bg-emerald-50";
  return `rounded border bg-white px-3 py-2 text-xs font-medium leading-tight disabled:opacity-50 ${color}`;
}
