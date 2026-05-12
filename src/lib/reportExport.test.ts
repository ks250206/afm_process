import { describe, expect, it } from "vitest";
import { createReportHtml, createScreenHtml, type ReportOptions } from "./reportExport";

describe("report export", () => {
  const options: ReportOptions = {
    title: "afmProcess Report",
    generatedAt: "2026-05-12T00:00:00.000Z",
    metrics: [{ label: "Shape", value: "256 x 256" }],
    settings: [{ label: "Histogram x scale", value: "log" }],
    imageGroups: [
      {
        title: "Processed images",
        images: [
          { title: "Before", dataUrl: "data:image/png;base64,before" },
          { title: "After", dataUrl: "data:image/png;base64,after" },
          { title: "Filter", dataUrl: "data:image/png;base64,filter" },
        ],
      },
      {
        title: "Masks",
        images: [
          { title: "Reference mask", dataUrl: "data:image/png;base64,ref" },
          { title: "Correction mask", dataUrl: "data:image/png;base64,cor" },
        ],
      },
      {
        title: "Histograms",
        images: [
          { title: "Histogram Before", dataUrl: "data:image/png;base64,hist-before" },
          { title: "Histogram After", dataUrl: "data:image/png;base64,hist-after" },
        ],
      },
    ],
  };

  it("creates a self-contained report with metrics, settings, and images", () => {
    const html = createReportHtml(options);

    expect(html).toContain("<!doctype html>");
    expect(html).toContain("Metrics");
    expect(html).toContain("Settings");
    expect(html).toContain("Processed images");
    expect(html).toContain("Masks");
    expect(html).toContain("Histograms");
    expect(html).toContain("Shape");
    expect(html).toContain("256 x 256");
    expect(html).toContain("Histogram x scale");
    expect(html).toContain("data:image/png;base64,before");
    expect(html).not.toContain("<script");
  });

  it("creates a static screen snapshot html", () => {
    const html = createScreenHtml(options);

    expect(html).toContain("<!doctype html>");
    expect(html).toContain("afmProcess");
    expect(html).toContain("Before");
    expect(html).toContain("After");
    expect(html).toContain("Filter");
    expect(html).toContain("Reference mask");
    expect(html).toContain("Correction mask");
    expect(html).toContain("Histogram");
    expect(html).toContain("data:image/png;base64,hist-after");
    expect(html).not.toContain("<script");
  });
});
