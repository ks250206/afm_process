import type { ColorRange, ColorScale } from "./colorMap";

export type ReportImage = {
  title: string;
  dataUrl: string | null;
};

export type ReportImageGroup = {
  title: string;
  images: ReportImage[];
};

export type ReportMetric = {
  label: string;
  value: string | number;
};

export type ReportOptions = {
  title: string;
  generatedAt: string;
  imageGroups: ReportImageGroup[];
  metrics: ReportMetric[];
  settings: ReportMetric[];
};

export function createReportHtml(options: ReportOptions): string {
  const imageGroups = options.imageGroups
    .map(
      (group) => `
        <section class="group">
          <h2>${escapeHtml(group.title)}</h2>
          <div class="image-grid">
            ${group.images.map(renderImageCard).join("")}
          </div>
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
    * { box-sizing: border-box; }
    :root { color-scheme: light; font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
    body { margin: 0; background: #f5f7f8; color: #0f172a; }
    main { max-width: 1440px; margin: 0 auto; padding: 24px; }
    header { margin-bottom: 20px; }
    h1 { margin: 0; font-size: 28px; }
    h2 { margin: 0 0 10px; font-size: 17px; }
    h3 { margin: 0 0 8px; font-size: 14px; }
    .meta { margin-top: 4px; color: #64748b; font-size: 13px; }
    .layout { display: grid; grid-template-columns: minmax(280px, 320px) minmax(0, 1fr); column-gap: 32px; row-gap: 18px; align-items: start; }
    aside { display: grid; min-width: 0; gap: 14px; }
    .content { display: grid; min-width: 0; gap: 18px; }
    .group { min-width: 0; border: 1px solid #dbe3ec; border-radius: 8px; background: #fff; padding: 14px; }
    .image-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: 12px; }
    .card { border: 1px solid #dbe3ec; border-radius: 8px; background: #fff; padding: 14px; }
    .image-card { min-width: 0; border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px; }
    .card img { display: block; width: 100%; height: auto; background: #111827; border-radius: 4px; }
    .image-card img { display: block; width: 100%; height: auto; background: #111827; border-radius: 4px; }
    .empty { display: grid; min-height: 160px; place-items: center; background: #111827; color: #94a3b8; border-radius: 4px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { border-bottom: 1px solid #e2e8f0; padding: 7px 8px; text-align: left; }
    th { color: #475569; width: 42%; font-weight: 600; }
    @media (max-width: 900px) { .layout { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  <main>
    <header>
      <h1>${escapeHtml(options.title)}</h1>
      <p class="meta">Generated at ${escapeHtml(options.generatedAt)}</p>
    </header>
    <div class="layout">
      <aside>
        <section class="card">
          <h2>Metrics</h2>
          ${renderTable(options.metrics)}
        </section>
        <section class="card">
          <h2>Settings</h2>
          ${renderTable(options.settings)}
        </section>
      </aside>
      <div class="content">
        ${imageGroups}
      </div>
    </div>
  </main>
</body>
</html>`;
}

export function createScreenHtml(options: ReportOptions): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(options.title)}</title>
  <style>
    :root { color-scheme: light; font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
    body { margin: 0; background: #f5f7f8; color: #0f172a; }
    .shell { display: grid; grid-template-columns: 280px minmax(0, 1fr); min-height: 100vh; }
    aside { border-right: 1px solid #dbe3ec; background: #fff; padding: 18px 16px; }
    main { padding: 18px; }
    h1 { margin: 0 0 4px; font-size: 24px; }
    h2 { margin: 0 0 10px; font-size: 15px; }
    h3 { margin: 0 0 8px; font-size: 14px; }
    .meta { margin: 0 0 18px; color: #64748b; font-size: 12px; }
    .panel { border: 1px solid #dbe3ec; border-radius: 8px; background: #fff; padding: 12px; }
    .side-section { margin-top: 18px; }
    .grid-main { display: grid; grid-template-rows: minmax(0, 1fr) minmax(0, .9fr); gap: 14px; }
    .top { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
    .bottom { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
    .hist-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
    .span-2 { grid-column: span 2; }
    img { display: block; width: 100%; height: auto; background: #111827; border-radius: 4px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { border-bottom: 1px solid #e2e8f0; padding: 6px 0; text-align: left; vertical-align: top; }
    th { color: #64748b; width: 48%; font-weight: 600; }
    @media (max-width: 1000px) { .shell { grid-template-columns: 1fr; } aside { border-right: 0; border-bottom: 1px solid #dbe3ec; } .top, .bottom { grid-template-columns: 1fr; } .span-2 { grid-column: auto; } }
  </style>
</head>
<body>
  <div class="shell">
    <aside>
      <p class="meta">AFM5300E</p>
      <h1>afmProcess</h1>
      <p class="meta">Generated at ${escapeHtml(options.generatedAt)}</p>
      <section class="side-section">
        <h2>Metrics</h2>
        ${renderTable(options.metrics)}
      </section>
      <section class="side-section">
        <h2>Settings</h2>
        ${renderTable(options.settings)}
      </section>
    </aside>
    <main>
      <div class="grid-main">
        <div class="top">
          ${renderImagePanel(findImage(options, "Before"))}
          ${renderImagePanel(findImage(options, "After"))}
          ${renderImagePanel(findImage(options, "Filter"))}
        </div>
        <div class="bottom">
          ${renderImagePanel(findImage(options, "Reference mask"))}
          ${renderImagePanel(findImage(options, "Correction mask"))}
          <section class="panel span-2">
            <h2>Histogram</h2>
            <div class="hist-grid">
              ${renderImageCard(findImageInGroup(options, "Histograms", "Before"))}
              ${renderImageCard(findImageInGroup(options, "Histograms", "After"))}
            </div>
          </section>
        </div>
      </div>
    </main>
  </div>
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

function renderImageCard(image: ReportImage): string {
  return `<section class="image-card">
    <h3>${escapeHtml(image.title)}</h3>
    ${
      image.dataUrl
        ? `<img src="${image.dataUrl}" alt="${escapeHtml(image.title)}" />`
        : `<p class="empty">No data</p>`
    }
  </section>`;
}

function renderImagePanel(image: ReportImage): string {
  return `<section class="panel">
    <h2>${escapeHtml(image.title)}</h2>
    ${
      image.dataUrl
        ? `<img src="${image.dataUrl}" alt="${escapeHtml(image.title)}" />`
        : `<p class="empty">No data</p>`
    }
  </section>`;
}

function findImage(options: ReportOptions, title: string): ReportImage {
  for (const group of options.imageGroups) {
    const image = group.images.find((item) => item.title === title);
    if (image) {
      return image;
    }
  }
  return { title, dataUrl: null };
}

function findImageInGroup(options: ReportOptions, groupTitle: string, title: string): ReportImage {
  const group = options.imageGroups.find((item) => item.title === groupTitle);
  const image = group?.images.find((item) => item.title === title);
  return image ?? { title, dataUrl: null };
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
