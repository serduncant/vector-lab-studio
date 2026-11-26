import { create } from "zustand";
import { PRESETS, type PresetId } from "@/lib/engine/presets";
import type { RasterInput, SvgoOptions, VectorizationParams, VectorizationResult } from "@/lib/engine/types";

export interface SourceImage { name: string; url: string; raster: RasterInput }
export type ViewMode = "split" | "side" | "ghost" | "heatmap";
export interface DeltaEMetrics { mean: number; p95: number; max: number; heatmapUrl: string }
export interface SvgOutputs { raw: string; optimized: string; url: string; rawBytes: number; optBytes: number; pathCount: number; nodeCount: number }
export interface Transform { zoom: number; x: number; y: number }

interface VectorState {
  source: SourceImage | null;
  preset: PresetId;
  params: VectorizationParams;
  status: "idle" | "running" | "done" | "error";
  stage: string;
  progress: number;
  error: string | null;
  result: VectorizationResult | null;
  wallMs: number | null;
  runParams: VectorizationParams | null;
  outputs: SvgOutputs | null;
  metrics: DeltaEMetrics | null;
  view: ViewMode;
  nodeInspector: boolean;
  ghostOpacity: number;
  split: number;
  transform: Transform;
  setSource: (s: SourceImage | null) => void;
  setParam: <K extends keyof VectorizationParams>(k: K, v: VectorizationParams[K]) => void;
  setSvgo: (k: keyof SvgoOptions, v: boolean) => void;
  applyPreset: (id: PresetId) => void;
  set: (patch: Partial<VectorState>) => void;
}

export const useVectorStore = create<VectorState>((set) => ({
  source: null,
  preset: "illustration",
  params: PRESETS.illustration.params,
  status: "idle",
  stage: "",
  progress: 0,
  error: null,
  result: null,
  wallMs: null,
  runParams: null,
  outputs: null,
  metrics: null,
  view: "split",
  nodeInspector: false,
  ghostOpacity: 0.5,
  split: 0.5,
  transform: { zoom: 1, x: 0, y: 0 },
  setSource: (source) => set({ source, result: null, outputs: null, metrics: null, status: "idle", error: null }),
  setParam: (k, v) => set((s) => ({ params: { ...s.params, [k]: v }, preset: k === "precision" ? s.preset : "custom" })),
  setSvgo: (k, v) => set((s) => ({ params: { ...s.params, svgo: { ...s.params.svgo, [k]: v } } })),
  applyPreset: (id) => set((s) => (id === "custom" ? { preset: id } : { preset: id, params: PRESETS[id].params })),
  set: (patch) => set(patch),
}));
