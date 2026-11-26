import { vectorizeSync } from "./localPipelineStub";
import type { WorkerRequest, WorkerResponse } from "./types";

const ctx = self as unknown as { postMessage: (m: WorkerResponse) => void; onmessage: ((e: MessageEvent<WorkerRequest>) => void) | null };

ctx.onmessage = (e) => {
  const { id, input, params } = e.data;
  try {
    const result = vectorizeSync(input, params, (stage, progress) => ctx.postMessage({ type: "progress", id, stage, progress }));
    ctx.postMessage({ type: "result", id, result });
  } catch (err) {
    ctx.postMessage({ type: "error", id, message: err instanceof Error ? err.message : String(err) });
  }
};
