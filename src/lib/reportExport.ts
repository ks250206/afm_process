import type { ColorRange, ColorScale } from "./colorMap";

export type ReportImage = {
  title: string;
  dataUrl: string | null;
};

export type ReportMetric = {
  label: string;
  value: string | number;
};

export type ReportOptions = {
  title: string;
  generatedAt: string;
  images: ReportImage[];
  metrics: ReportMetric[];
  settings: ReportMetric[];
};

export function createReportHtml(options: ReportOptions): string {
  const imageSections = options.images
    .map(
      (image) => `
        <section class="card">
          <h2>${escapeHtml(image.title)}</h2>
          ${
            image.dataUrl
              ? `<img src="${image.dataUrl}" alt="${escapeHtml(image.title)}" />`
              : `<p class="empty">No data</p>`
          }
        </section>`,
    )
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(options.title)}</title>
  <style>
    :root { color-scheme: light; font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
    body { margin: 0; background: #f5f7f8; color: #0f172a; }
    main { max-width: 1280px; margin: 0 auto; padding: 24px; }
    header { margin-bottom: 20px; }
    h1 { margin: 0; font-size: 28px; }
    h2 { margin: 0 0 10px; font-size: 16px; }
    .meta { margin-top: 4px; color: #64748b; font-size: 13px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 16px; }
    .card { border: 1px solid #dbe3ec; border-radius: 8px; background: #fff; padding: 14px; }
    .card img { display: block; width: 100%; height: auto; background: #111827; border-radius: 4px; }
    .empty { display: grid; min-height: 160px; place-items: center; background: #111827; color: #94a3b8; border-radius: 4px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { border-bottom: 1px solid #e2e8f0; padding: 7px 8px; text-align: left; }
    th { color: #475569; width: 42%; font-weight: 600; }
  </style>
</head>
<body>
  <main>
    <header>
      <h1>${escapeHtml(options.title)}</h1>
      <p class="meta">Generated at ${escapeHtml(options.generatedAt)}</p>
    </header>
    <div class="grid">
      <section class="card">
        <h2>Metrics</h2>
        ${renderTable(options.metrics)}
      </section>
      <section class="card">
        <h2>Settings</h2>
        ${renderTable(options.settings)}
      </section>
      ${imageSections}
    </div>
  </main>
</body>
</html>`;
}

export function formatRange(range: ColorRange | null): string {
  return range ? `${range.min.toExponential(3)} to ${range.max.toExponential(3)}` : "-";
}

export function formatScale(scale: ColorScale): string {
  return scale === "log" ? "log" : "linear";
}

function renderTable(rows: ReportMetric[]): string {
  return `<table><tbody>${rows
    .map(
      (row) =>
        `<tr><th>${escapeHtml(row.label)}</th><td>${escapeHtml(String(row.value))}</td></tr>`,
    )
    .join("")}</tbody></table>`;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
