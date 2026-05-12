import { describe, expect, it } from "vitest";
import { createReportHtml } from "./reportExport";

describe("report export", () => {
  it("creates a self-contained report with metrics, settings, and images", () => {
    const html = createReportHtml({
      title: "afmProcess Report",
      generatedAt: "2026-05-12T00:00:00.000Z",
      metrics: [{ label: "Shape", value: "256 x 256" }],
      settings: [{ label: "Histogram x scale", value: "log" }],
      images: [{ title: "Before", dataUrl: "data:image/png;base64,abc" }],
    });

    expect(html).toContain("<!doctype html>");
    expect(html).toContain("Shape");
    expect(html).toContain("256 x 256");
    expect(html).toContain("Histogram x scale");
    expect(html).toContain("data:image/png;base64,abc");
    expect(html).not.toContain("<script");
  });
});
