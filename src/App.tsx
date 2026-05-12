import { type ChangeEvent, type PointerEvent, useEffect, useMemo, useRef, useState } from "react";
import { CanvasPanel } from "./components/CanvasPanel";
import { HistogramPanel } from "./components/HistogramPanel";
import { Sidebar } from "./components/Sidebar";
import { useHistogramWorker } from "./hooks/useHistogramWorker";
import { createHitachiCsvBlob, decodeAfmCsvDocument, type AfmCsvDocument } from "./lib/afmCsv";
import { getMatrixRange, type ColorRange, type ColorScale } from "./lib/colorMap";
import { downloadBlob, downloadText } from "./lib/download";
import { getErrorMessage } from "./lib/errors";
import {
  DEFAULT_HISTOGRAM_BIN_WIDTH,
  DEFAULT_HISTOGRAM_POINTS_PER_DECADE,
} from "./lib/histogramSettings";
import {
  createHistogramCsvBlob,
  createHistogramPngBlob,
  type HistogramExportOptions,
} from "./lib/histogramExport";
import {
  getRegionLabel,
  hitRegion,
  hitResizeHandle,
  MIN_REGION_SIZE,
  moveRect,
  resizeRect,
} from "./lib/maskGeometry";
import {
  clampRect,
  countMask,
  createRegionId,
  maskFromRegions,
  maskToMatrix,
  parseMaskJson,
  regionsFromMask,
  serializeMask,
} from "./lib/masks";
import { getStats, processImage } from "./lib/processing";
import {
  createReportHtml,
  createScreenHtml,
  formatRange,
  formatScale,
  type ReportImage,
  type ReportOptions,
} from "./lib/reportExport";
import type { DragOperation, MaskMode, MaskRegion, Matrix, Point, Rect } from "./lib/types";

function App() {
  const beforeCanvasRef = useRef<HTMLCanvasElement>(null);
  const afterCanvasRef = useRef<HTMLCanvasElement>(null);
  const filterCanvasRef = useRef<HTMLCanvasElement>(null);
  const refMaskCanvasRef = useRef<HTMLCanvasElement>(null);
  const correctionMaskCanvasRef = useRef<HTMLCanvasElement>(null);
  const [image, setImage] = useState<Matrix | null>(null);
  const [csvFileName, setCsvFileName] = useState<string | null>(null);
  const [csvDocument, setCsvDocument] = useState<AfmCsvDocument | null>(null);
  const [regions, setRegions] = useState<MaskRegion[]>([]);
  const [history, setHistory] = useState<MaskRegion[][]>([]);
  const [maskMode, setMaskMode] = useState<MaskMode>("ref");
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null);
  const [dragOperation, setDragOperation] = useState<DragOperation | null>(null);
  const [dragPreview, setDragPreview] = useState<Rect | null>(null);
  const [histogramBinWidth, setHistogramBinWidth] = useState(DEFAULT_HISTOGRAM_BIN_WIDTH);
  const [histogramPointsPerDecade, setHistogramPointsPerDecade] = useState(
    DEFAULT_HISTOGRAM_POINTS_PER_DECADE,
  );
  const [showHistogramCount, setShowHistogramCount] = useState(true);
  const [showHistogramCumulative, setShowHistogramCumulative] = useState(true);
  const [histogramLogX, setHistogramLogX] = useState(false);
  const [histogramLogCountY, setHistogramLogCountY] = useState(false);
  const [beforeColorRange, setBeforeColorRange] = useState<ColorRange | null>(null);
  const [afterColorRange, setAfterColorRange] = useState<ColorRange | null>(null);
  const [filterColorRange, setFilterColorRange] = useState<ColorRange | null>(null);
  const [histogramXRange, setHistogramXRange] = useState<ColorRange | null>(null);
  const [beforeColorScale, setBeforeColorScale] = useState<ColorScale>("linear");
  const [afterColorScale, setAfterColorScale] = useState<ColorScale>("linear");
  const [filterColorScale, setFilterColorScale] = useState<ColorScale>("linear");
  const [afterColorRangeDirty, setAfterColorRangeDirty] = useState(false);
  const [filterColorRangeDirty, setFilterColorRangeDirty] = useState(false);
  const [histogramXRangeDirty, setHistogramXRangeDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const imageShape = useMemo(() => {
    if (!image) {
      return null;
    }
    return { rows: image.length, cols: image[0]?.length ?? 0 };
  }, [image]);

  const correctionRegions = useMemo(
    () => regions.filter((region) => region.mode === "correction"),
    [regions],
  );
  const refRegions = useMemo(() => regions.filter((region) => region.mode === "ref"), [regions]);

  const correctionMask = useMemo(() => {
    if (!imageShape) {
      return null;
    }
    return maskFromRegions(correctionRegions, imageShape.rows, imageShape.cols);
  }, [correctionRegions, imageShape]);

  const refMask = useMemo(() => {
    if (!imageShape) {
      return null;
    }
    return maskFromRegions(refRegions, imageShape.rows, imageShape.cols);
  }, [imageShape, refRegions]);

  const processed = useMemo(() => {
    if (!image || !correctionMask || !refMask) {
      return null;
    }

    try {
      const { filter, after } = processImage(
        correctionMask,
        refMask,
        image,
        beforeColorScale === "log" ? "log" : "linear",
      );
      return { filter, after, error: null };
    } catch (processingError) {
      return { filter: null, after: null, error: getErrorMessage(processingError) };
    }
  }, [beforeColorScale, image, correctionMask, refMask]);

  const stats = useMemo(() => (image ? getStats(image) : null), [image]);
  const histogram = useHistogramWorker(
    image,
    processed?.after ?? null,
    histogramBinWidth,
    histogramPointsPerDecade,
    histogramLogX,
  );
  const selectedRegion = regions.find((region) => region.id === selectedRegionId) ?? null;
  const selectedLabel = selectedRegion ? getRegionLabel(selectedRegion, regions) : null;
  const correctionCount = correctionMask ? countMask(correctionMask) : 0;
  const refCount = refMask ? countMask(refMask) : 0;

  useEffect(() => {
    if (!processed?.after) {
      if (!afterColorRangeDirty) {
        setAfterColorRange(null);
      }
      return;
    }

    if (!afterColorRangeDirty) {
      setAfterColorRange(getMatrixRange(processed.after));
    }
  }, [afterColorRangeDirty, processed?.after]);

  useEffect(() => {
    if (!processed?.filter) {
      if (!filterColorRangeDirty) {
        setFilterColorRange(null);
      }
      return;
    }

    if (!filterColorRangeDirty) {
      setFilterColorRange(getMatrixRange(processed.filter));
    }
  }, [filterColorRangeDirty, processed?.filter]);

  useEffect(() => {
    const series = histogram.histogram?.series;
    if (!series || series.length === 0) {
      if (!histogramXRangeDirty) {
        setHistogramXRange(null);
      }
      return;
    }

    if (!histogramXRangeDirty) {
      setHistogramXRange({
        min: series[0].binStart,
        max: series[series.length - 1].binEnd,
      });
    }
  }, [histogram.histogram, histogramXRangeDirty]);

  useEffect(() => {
    function handleDeleteKey(event: KeyboardEvent): void {
      if (event.key !== "Delete" || !selectedRegion) {
        return;
      }
      if (isEditableTarget(event.target)) {
        return;
      }

      event.preventDefault();
      const snapshot = regions.map((region) => ({ ...region, rect: { ...region.rect } }));
      setHistory((items) => [...items.slice(-19), snapshot]);
      setRegions((items) => items.filter((region) => region.id !== selectedRegion.id));
      setSelectedRegionId(null);
    }

    window.addEventListener("keydown", handleDeleteKey);
    return () => window.removeEventListener("keydown", handleDeleteKey);
  }, [regions, selectedRegion]);

  async function handleCsvUpload(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    try {
      setError(null);
      const nextDocument = decodeAfmCsvDocument(await file.arrayBuffer());
      const nextImage = nextDocument.matrix;
      setImage(nextImage);
      setCsvFileName(file.name);
      setCsvDocument(nextDocument);
      setBeforeColorRange(getMatrixRange(nextImage));
      setAfterColorRange(null);
      setFilterColorRange(null);
      setHistogramXRange(null);
      setBeforeColorScale("linear");
      setAfterColorScale("linear");
      setFilterColorScale("linear");
      setAfterColorRangeDirty(false);
      setFilterColorRangeDirty(false);
      setHistogramXRangeDirty(false);
      setRegions([]);
      setSelectedRegionId(null);
      setHistory([]);
    } catch (csvError) {
      setError(getErrorMessage(csvError));
    } finally {
      event.target.value = "";
    }
  }

  async function handleMaskUpload(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];
    if (!file || !imageShape) {
      return;
    }

    try {
      setError(null);
      const nextMask = parseMaskJson(await file.text(), imageShape.rows, imageShape.cols);
      const nextRegions = regionsFromMask(nextMask, maskMode);
      pushHistory();
      setRegions((items) => [
        ...items.filter((region) => region.mode !== maskMode),
        ...nextRegions,
      ]);
      setSelectedRegionId(nextRegions[0]?.id ?? null);
    } catch (maskError) {
      setError(getErrorMessage(maskError));
    } finally {
      event.target.value = "";
    }
  }

  function handlePointerDown(event: PointerEvent<HTMLCanvasElement>): void {
    const point = getImagePoint(event);
    if (!point || !imageShape) {
      return;
    }

    const selected = regions.find((region) => region.id === selectedRegionId);
    const handle = selected ? hitResizeHandle(selected.rect, point) : null;
    if (selected && handle) {
      pushHistory();
      setDragOperation({
        type: "resize",
        id: selected.id,
        handle,
        start: point,
        rect: selected.rect,
      });
      return;
    }

    const hit = hitRegion(regions, point);
    if (hit) {
      pushHistory();
      setSelectedRegionId(hit.id);
      setMaskMode(hit.mode);
      setDragOperation({ type: "move", id: hit.id, start: point, rect: hit.rect });
      return;
    }

    setSelectedRegionId(null);
    setDragOperation({ type: "create", mode: maskMode, start: point });
    setDragPreview(null);
  }

  function handlePointerMove(event: PointerEvent<HTMLCanvasElement>): void {
    const point = getImagePoint(event);
    if (!point || !dragOperation || !imageShape) {
      return;
    }

    if (dragOperation.type === "create") {
      setDragPreview({
        x0: dragOperation.start.x,
        y0: dragOperation.start.y,
        x1: point.x + 1,
        y1: point.y + 1,
      });
      return;
    }

    if (dragOperation.type === "move") {
      updateRegionRect(
        dragOperation.id,
        moveRect(
          dragOperation.rect,
          point.x - dragOperation.start.x,
          point.y - dragOperation.start.y,
          imageShape.rows,
          imageShape.cols,
        ),
      );
      return;
    }

    updateRegionRect(
      dragOperation.id,
      resizeRect(
        dragOperation.rect,
        dragOperation.handle,
        point.x - dragOperation.start.x,
        point.y - dragOperation.start.y,
        imageShape.rows,
        imageShape.cols,
      ),
    );
  }

  function handlePointerUp(event: PointerEvent<HTMLCanvasElement>): void {
    const point = getImagePoint(event);
    if (!dragOperation || !imageShape) {
      endDrag();
      return;
    }

    if (dragOperation.type === "create" && point) {
      createRegionFromDrag(
        dragOperation.start,
        point,
        dragOperation.mode,
        imageShape.rows,
        imageShape.cols,
      );
    }

    endDrag();
  }

  function createRegionFromDrag(
    start: Point,
    end: Point,
    mode: MaskMode,
    rows: number,
    cols: number,
  ): void {
    const rect = clampRect(
      {
        x0: start.x,
        y0: start.y,
        x1: end.x + 1,
        y1: end.y + 1,
      },
      rows,
      cols,
    );

    if (rect.x1 - rect.x0 < MIN_REGION_SIZE || rect.y1 - rect.y0 < MIN_REGION_SIZE) {
      return;
    }

    const region = { id: createRegionId(), mode, rect };
    pushHistory();
    setRegions((items) => [...items, region]);
    setSelectedRegionId(region.id);
  }

  function undo(): void {
    const previous = history.at(-1);
    if (!previous) {
      return;
    }

    setRegions(previous);
    setSelectedRegionId((id) => (id && previous.some((region) => region.id === id) ? id : null));
    setHistory((items) => items.slice(0, -1));
  }

  function clearActiveMask(): void {
    pushHistory();
    setRegions((items) => items.filter((region) => region.mode !== maskMode));
    setSelectedRegionId((id) => {
      const selected = regions.find((region) => region.id === id);
      return selected?.mode === maskMode ? null : id;
    });
  }

  function deleteSelected(): void {
    if (!selectedRegion) {
      return;
    }

    pushHistory();
    setRegions((items) => items.filter((region) => region.id !== selectedRegion.id));
    setSelectedRegionId(null);
  }

  function downloadMask(mode: MaskMode): void {
    if (!imageShape) {
      return;
    }
    const mask = maskFromRegions(
      regions.filter((region) => region.mode === mode),
      imageShape.rows,
      imageShape.cols,
    );
    downloadText(`${mode}_mask.json`, serializeMask(mask), "application/json");
  }

  function downloadPng(): void {
    const canvas = afterCanvasRef.current;
    if (!canvas) {
      return;
    }
    canvas.toBlob((blob) => {
      if (blob) {
        downloadBlob("afm_after.png", blob);
      }
    }, "image/png");
  }

  function downloadHitachiCsv(): void {
    if (!csvDocument || !processed?.after) {
      return;
    }
    downloadBlob("afm_after_hitachi.csv", createHitachiCsvBlob(csvDocument, processed.after));
  }

  function getHistogramExportOptions(): HistogramExportOptions {
    return {
      showCount: showHistogramCount,
      showCumulative: showHistogramCumulative,
      logX: histogramLogX,
      logCountY: histogramLogCountY,
      xRange: histogramXRange,
    };
  }

  function downloadHistogramCsv(): void {
    if (!histogram.histogram) {
      return;
    }
    downloadBlob("afm_histogram.csv", createHistogramCsvBlob(histogram.histogram));
  }

  async function downloadHistogramPngs(): Promise<void> {
    if (!histogram.histogram) {
      return;
    }

    try {
      const options = getHistogramExportOptions();
      const [beforeBlob, afterBlob] = await Promise.all([
        createHistogramPngBlob(histogram.histogram, "before", options),
        createHistogramPngBlob(histogram.histogram, "after", options),
      ]);
      downloadBlob("afm_histogram_before.png", beforeBlob);
      downloadBlob("afm_histogram_after.png", afterBlob);
    } catch (histogramError) {
      setError(getErrorMessage(histogramError));
    }
  }

  async function downloadScreenHtml(): Promise<void> {
    try {
      const html = createScreenHtml(await createReportOptions("afmProcess Screen"));
      downloadText("afm_screen.html", html, "text/html;charset=utf-8");
    } catch (reportError) {
      setError(getErrorMessage(reportError));
    }
  }

  async function downloadReportHtml(): Promise<void> {
    try {
      const html = createReportHtml(await createReportOptions("afmProcess Report"));
      downloadText("afm_report.html", html, "text/html;charset=utf-8");
    } catch (reportError) {
      setError(getErrorMessage(reportError));
    }
  }

  async function createReportOptions(title: string): Promise<ReportOptions> {
    const histogramImages = await createHistogramReportImages();
    return {
      title,
      generatedAt: new Date().toISOString(),
      metrics: [
        { label: "CSV file", value: csvFileName ?? "-" },
        { label: "Shape", value: stats ? `${stats.rows} x ${stats.cols}` : "-" },
        { label: "Input min", value: stats ? stats.min.toExponential(3) : "-" },
        { label: "Input max", value: stats ? stats.max.toExponential(3) : "-" },
        { label: "Reference px", value: refCount },
        { label: "Correction px", value: correctionCount },
        { label: "Reference masks", value: refRegions.length },
        { label: "Correction masks", value: correctionRegions.length },
      ],
      settings: [
        { label: "Before range", value: formatRange(beforeColorRange) },
        { label: "Before scale", value: formatScale(beforeColorScale) },
        { label: "After range", value: formatRange(afterColorRange) },
        { label: "After scale", value: formatScale(afterColorScale) },
        { label: "Filter range", value: formatRange(filterColorRange) },
        { label: "Filter scale", value: formatScale(filterColorScale) },
        { label: "Histogram x range", value: formatRange(histogramXRange) },
        { label: "Histogram x scale", value: histogramLogX ? "log" : "linear" },
        { label: "Histogram count y scale", value: histogramLogCountY ? "log" : "linear" },
        {
          label: "Histogram binning",
          value: histogramLogX
            ? `${histogramPointsPerDecade} points / decade`
            : histogramBinWidth.toExponential(2),
        },
      ],
      imageGroups: [
        {
          title: "Processed images",
          images: [
            { title: "Before", dataUrl: canvasToDataUrl(beforeCanvasRef.current) },
            { title: "After", dataUrl: canvasToDataUrl(afterCanvasRef.current) },
            { title: "Filter", dataUrl: canvasToDataUrl(filterCanvasRef.current) },
          ],
        },
        {
          title: "Masks",
          images: [
            { title: "Reference mask", dataUrl: canvasToDataUrl(refMaskCanvasRef.current) },
            { title: "Correction mask", dataUrl: canvasToDataUrl(correctionMaskCanvasRef.current) },
          ],
        },
        {
          title: "Histograms",
          images: histogramImages,
        },
      ],
    };
  }

  async function createHistogramReportImages(): Promise<ReportImage[]> {
    if (!histogram.histogram) {
      return [
        { title: "Histogram Before", dataUrl: null },
        { title: "Histogram After", dataUrl: null },
      ];
    }

    const options = getHistogramExportOptions();
    const [beforeBlob, afterBlob] = await Promise.all([
      createHistogramPngBlob(histogram.histogram, "before", options),
      createHistogramPngBlob(histogram.histogram, "after", options),
    ]);
    return [
      { title: "Histogram Before", dataUrl: await blobToDataUrl(beforeBlob) },
      { title: "Histogram After", dataUrl: await blobToDataUrl(afterBlob) },
    ];
  }

  function handleHistogramLogXChange(nextLogX: boolean): void {
    setHistogramLogX(nextLogX);
  }

  function updateBeforeColorRange(range: ColorRange): void {
    setBeforeColorRange(range);
  }

  function updateAfterColorRange(range: ColorRange): void {
    setAfterColorRange(range);
    setAfterColorRangeDirty(true);
  }

  function updateFilterColorRange(range: ColorRange): void {
    setFilterColorRange(range);
    setFilterColorRangeDirty(true);
  }

  function updateHistogramXRange(range: ColorRange): void {
    setHistogramXRange(range);
    setHistogramXRangeDirty(true);
  }

  function autoBeforeColorRange(): void {
    if (!image) {
      return;
    }
    setBeforeColorRange(getMatrixRange(image));
  }

  function autoAfterColorRange(): void {
    if (!processed?.after) {
      return;
    }
    setAfterColorRange(getMatrixRange(processed.after));
    setAfterColorRangeDirty(false);
  }

  function autoFilterColorRange(): void {
    if (!processed?.filter) {
      return;
    }
    setFilterColorRange(getMatrixRange(processed.filter));
    setFilterColorRangeDirty(false);
  }

  function autoHistogramXRange(): void {
    const series = histogram.histogram?.series;
    if (!series || series.length === 0) {
      return;
    }
    setHistogramXRange({
      min: series[0].binStart,
      max: series[series.length - 1].binEnd,
    });
    setHistogramXRangeDirty(false);
  }

  function pushHistory(): void {
    const snapshot = regions.map((region) => ({ ...region, rect: { ...region.rect } }));
    setHistory((items) => [...items.slice(-19), snapshot]);
  }

  function updateRegionRect(id: string, rect: Rect): void {
    setRegions((items) => items.map((region) => (region.id === id ? { ...region, rect } : region)));
  }

  function endDrag(): void {
    setDragOperation(null);
    setDragPreview(null);
  }

  function getImagePoint(event: PointerEvent<HTMLCanvasElement>): Point | null {
    const canvas = beforeCanvasRef.current;
    if (!canvas) {
      return null;
    }

    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(((event.clientX - rect.left) / rect.width) * canvas.width);
    const y = Math.floor(((event.clientY - rect.top) / rect.height) * canvas.height);

    if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) {
      return null;
    }

    return { x, y };
  }

  return (
    <main className="h-screen overflow-hidden bg-[#f5f7f8] text-slate-800">
      <div className="grid h-screen lg:grid-cols-[280px_minmax(0,1fr)]">
        <Sidebar
          stats={stats}
          csvFileName={csvFileName}
          maskMode={maskMode}
          selectedLabel={selectedLabel}
          hasImage={Boolean(image)}
          hasSelectedRegion={Boolean(selectedRegion)}
          hasProcessedImage={Boolean(processed?.after)}
          hasCsvDocument={Boolean(csvDocument)}
          hasHistogram={Boolean(histogram.histogram)}
          historyLength={history.length}
          correctionCount={correctionCount}
          refCount={refCount}
          correctionRegionCount={correctionRegions.length}
          refRegionCount={refRegions.length}
          onCsvUpload={handleCsvUpload}
          onMaskUpload={handleMaskUpload}
          onMaskModeChange={setMaskMode}
          onUndo={undo}
          onClearActiveMask={clearActiveMask}
          onDeleteSelected={deleteSelected}
          onDownloadMask={downloadMask}
          onDownloadPng={downloadPng}
          onDownloadHitachiCsv={downloadHitachiCsv}
          onDownloadHistogramCsv={downloadHistogramCsv}
          onDownloadHistogramPngs={downloadHistogramPngs}
          onDownloadScreenHtml={downloadScreenHtml}
          onDownloadReportHtml={downloadReportHtml}
        />

        <section className="h-screen min-w-0 overflow-hidden px-4 py-4 lg:px-6">
          <div className="flex h-full min-w-0 flex-col gap-3">
            <Toast message={error ?? processed?.error ?? null} />
            <div className="grid min-h-0 flex-1 gap-3 lg:grid-rows-[minmax(0,1fr)_minmax(0,0.9fr)]">
              <div className="grid min-h-0 gap-3 lg:grid-cols-3">
                <CanvasPanel
                  title="Before"
                  matrix={image}
                  palette="inferno"
                  regions={regions}
                  activeMode={maskMode}
                  selectedRegionId={selectedRegionId}
                  dragPreview={dragPreview}
                  canvasRef={beforeCanvasRef}
                  editable
                  colorRange={beforeColorRange}
                  colorScale={beforeColorScale}
                  onColorRangeChange={updateBeforeColorRange}
                  onColorScaleChange={setBeforeColorScale}
                  onAutoColorRange={autoBeforeColorRange}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerLeave={endDrag}
                />
                <CanvasPanel
                  title="After"
                  matrix={processed?.after ?? null}
                  palette="inferno"
                  canvasRef={afterCanvasRef}
                  colorRange={afterColorRange}
                  colorScale={afterColorScale}
                  onColorRangeChange={updateAfterColorRange}
                  onColorScaleChange={setAfterColorScale}
                  onAutoColorRange={autoAfterColorRange}
                />
                <CanvasPanel
                  title="Filter"
                  matrix={processed?.filter ?? null}
                  palette="hot"
                  canvasRef={filterCanvasRef}
                  colorRange={filterColorRange}
                  colorScale={filterColorScale}
                  onColorRangeChange={updateFilterColorRange}
                  onColorScaleChange={setFilterColorScale}
                  onAutoColorRange={autoFilterColorRange}
                />
              </div>
              <div className="grid min-h-0 gap-3 lg:grid-cols-4">
                <CanvasPanel
                  title="Reference mask"
                  matrix={refMask ? maskToMatrix(refMask) : null}
                  palette="gray"
                  canvasRef={refMaskCanvasRef}
                  imageOutline
                />
                <CanvasPanel
                  title="Correction mask"
                  matrix={correctionMask ? maskToMatrix(correctionMask) : null}
                  palette="gray"
                  canvasRef={correctionMaskCanvasRef}
                  imageOutline
                />
                <div className="min-h-0 lg:col-span-2">
                  <HistogramPanel
                    histogram={histogram.histogram}
                    isLoading={histogram.isLoading}
                    histogramError={histogram.error}
                    binWidth={histogramBinWidth}
                    onBinWidthChange={setHistogramBinWidth}
                    pointsPerDecade={histogramPointsPerDecade}
                    onPointsPerDecadeChange={setHistogramPointsPerDecade}
                    showCount={showHistogramCount}
                    onShowCountChange={setShowHistogramCount}
                    showCumulative={showHistogramCumulative}
                    onShowCumulativeChange={setShowHistogramCumulative}
                    logX={histogramLogX}
                    onLogXChange={handleHistogramLogXChange}
                    logCountY={histogramLogCountY}
                    onLogCountYChange={setHistogramLogCountY}
                    xRange={histogramXRange}
                    onXRangeChange={updateHistogramXRange}
                    onAutoXRange={autoHistogramXRange}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

function isEditableTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    (target instanceof HTMLElement && target.isContentEditable)
  );
}

function Toast({ message }: { message: string | null }) {
  if (!message) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed top-4 right-4 z-50 max-w-md rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 shadow-2xl">
      {message}
    </div>
  );
}

function canvasToDataUrl(canvas: HTMLCanvasElement | null): string | null {
  if (!canvas) {
    return null;
  }
  return canvas.toDataURL("image/png");
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Blob data URL conversion failed."));
      }
    });
    reader.addEventListener("error", () => reject(reader.error ?? new Error("Blob read failed.")));
    reader.readAsDataURL(blob);
  });
}

export default App;
