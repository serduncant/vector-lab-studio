/**
 * Runs an engine inside a Web Worker so the UI never blocks. A WASM engine can reuse
 * this bridge by pointing `createWorker` at a worker that loads its .wasm module and
 * speaks the same WorkerRequest/WorkerResponse protocol.
 */
import type { VectorizationPipeline } from "./pipeline";
import { LOCAL_ENGINE_INFO, vectorizeSync } from "./localPipelineStub";
import type { EngineInfo, ProgressCallback, RasterInput, VectorizationParams, VectorizationResult, WorkerResponse } from "./types";

export class WorkerBridgePipeline implements VectorizationPipeline {
  private worker: Worker | null = null;
  private seq = 0;
  constructor(
    readonly info: EngineInfo = LOCAL_ENGINE_INFO,
    private createWorker: () => Worker = () => new Worker(new URL("./vectorize.worker.ts", import.meta.url), { type: "module" }),
  ) {}

  vectorize(input: RasterInput, params: VectorizationParams, onProgress?: ProgressCallback, signal?: AbortSignal): Promise<VectorizationResult> {
    if (typeof Worker === "undefined") return Promise.resolve(vectorizeSync(input, params, onProgress));
    const worker = (this.worker ??= this.createWorker());
    const id = ++this.seq;
    return new Promise((resolve, reject) => {
      const onMsg = (e: MessageEvent<WorkerResponse>) => {
        const m = e.data;
        if (m.id !== id) return;
        if (m.type === "progress") onProgress?.(m.stage, m.progress);
        else {
          worker.removeEventListener("message", onMsg);
          if (m.type === "result") resolve(m.result);
          else reject(new Error(m.message));
        }
      };
      worker.addEventListener("message", onMsg);
      worker.addEventListener("error", (ev) => reject(new Error(ev.message || "Worker error")), { once: true });
      signal?.addEventListener("abort", () => {
        this.dispose(); // hard-cancel the running job
        reject(new DOMException("Aborted", "AbortError"));
      }, { once: true });
      worker.postMessage({ type: "vectorize", id, input, params });
    });
  }

  dispose() {
    this.worker?.terminate();
    this.worker = null;
  }
}
