import { useEffect, useRef, useState } from "react";
import type { HistogramData } from "../lib/histogram";
import {
  matrixToFloat64Array,
  type HistogramWorkerRequest,
  type HistogramWorkerResponse,
} from "../lib/histogramWorkerProtocol";
import type { Matrix } from "../lib/types";

type HistogramWorkerState = {
  histogram: HistogramData | null;
  isLoading: boolean;
  error: string | null;
};

export function useHistogramWorker(
  before: Matrix | null,
  after: Matrix | null,
  binWidth: number,
  pointsPerDecade: number,
  logX: boolean,
): HistogramWorkerState {
  const workerRef = useRef<Worker | null>(null);
  const requestIdRef = useRef(0);
  const [state, setState] = useState<HistogramWorkerState>({
    histogram: null,
    isLoading: false,
    error: null,
  });

  useEffect(() => {
    workerRef.current = new Worker(new URL("../workers/histogramWorker.ts", import.meta.url), {
      type: "module",
    });

    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const worker = workerRef.current;
    if (!before || !after || !worker) {
      requestIdRef.current += 1;
      setState({ histogram: null, isLoading: false, error: null });
      return;
    }

    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setState((current) => ({ ...current, isLoading: true, error: null }));

    worker.onmessage = (event: MessageEvent<HistogramWorkerResponse>) => {
      const response = event.data;
      if (response.requestId !== requestIdRef.current) {
        return;
      }

      if ("error" in response) {
        setState((current) => ({
          ...current,
          isLoading: false,
          error: response.error ?? "Histogram worker failed.",
        }));
        return;
      }

      setState({ histogram: response.histogram, isLoading: false, error: null });
    };

    worker.onerror = (event) => {
      if (requestId !== requestIdRef.current) {
        return;
      }
      setState((current) => ({
        ...current,
        isLoading: false,
        error: event.message || "Histogram worker failed.",
      }));
    };

    const beforeValues = matrixToFloat64Array(before);
    const afterValues = matrixToFloat64Array(after);
    const message: HistogramWorkerRequest = {
      requestId,
      beforeBuffer: beforeValues.buffer,
      afterBuffer: afterValues.buffer,
      binWidth,
      pointsPerDecade,
      logX,
    };

    worker.postMessage(message, [beforeValues.buffer, afterValues.buffer] as Transferable[]);
  }, [after, before, binWidth, logX, pointsPerDecade]);

  return state;
}
