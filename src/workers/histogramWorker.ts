import { createHistogramDataFromValues } from "../lib/histogram";
import type {
  HistogramWorkerRequest,
  HistogramWorkerResponse,
} from "../lib/histogramWorkerProtocol";

self.onmessage = (event: MessageEvent<HistogramWorkerRequest>) => {
  const { requestId, beforeBuffer, afterBuffer, binWidth, pointsPerDecade, logX } = event.data;

  try {
    const histogram = createHistogramDataFromValues(
      new Float64Array(beforeBuffer),
      new Float64Array(afterBuffer),
      binWidth,
      pointsPerDecade,
      logX,
    );
    self.postMessage({ requestId, histogram } satisfies HistogramWorkerResponse);
  } catch (error) {
    self.postMessage({
      requestId,
      error: error instanceof Error ? error.message : String(error),
    } satisfies HistogramWorkerResponse);
  }
};
