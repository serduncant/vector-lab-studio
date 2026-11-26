import { getPipeline, registerPipelineFactory } from "./pipeline";
import { WorkerBridgePipeline } from "./workerBridge";

// Swap this factory to plug a WASM / WebGPU engine.
registerPipelineFactory(() => new WorkerBridgePipeline());

export { getPipeline, registerPipelineFactory };
