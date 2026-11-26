import type { EngineInfo, ProgressCallback, RasterInput, VectorizationParams, VectorizationResult } from "./types";

/**
 * Abstract engine contract. To plug a WASM/WebGPU engine (Potrace, VTracer, Trazor,
 * ONNX Runtime Web), implement this interface and call registerPipeline(). The UI,
 * hooks and store stay untouched.
 */
export interface VectorizationPipeline {
  readonly info: EngineInfo;
  vectorize(
    input: RasterInput,
    params: VectorizationParams,
    onProgress?: ProgressCallback,
    signal?: AbortSignal,
  ): Promise<VectorizationResult>;
  dispose?(): void;
}

let active: VectorizationPipeline | null = null;
let factory: (() => VectorizationPipeline) | null = null;

export function registerPipelineFactory(f: () => VectorizationPipeline) {
  active?.dispose?.();
  active = null;
  factory = f;
}

export function getPipeline(): VectorizationPipeline {
  if (!active) {
    if (!factory) throw new Error("No vectorization pipeline registered");
    active = factory();
  }
  return active;
}
