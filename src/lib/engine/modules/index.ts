/**
 * Structural reconstruction modules. Each stage is an independent contract so it can
 * be replaced by a WASM/WebGPU implementation later. `MODULE_STATUS` is shown in the UI
 * so users know exactly what the current engine really does.
 */
import type { Point, RasterInput, SubPath } from "../types";

export interface LabelMap { width: number; height: number; labels: Int32Array; palette: string[] }

/** Continuous stroke extraction (e.g. skeleton + stroke graph). */
export interface StrokeExtractor { extract(input: RasterInput, labels: LabelMap): { strokes: Point[][]; widths: number[] } }
/** Region segmentation & grouping (trapped-ball, SAM, graph merging). */
export interface RegionMerger { merge(labels: LabelMap, minArea: number): LabelMap }
/** Shape reconstruction (occlusion completion, layer ordering). */
export interface ShapeReconstructor { reconstruct(labels: LabelMap): { layers: LabelMap[] } }
/** Centerline extraction for thin strokes. */
export interface CenterlineExtractor { extract(mask: Uint8Array, width: number, height: number, maxStroke: number): Point[][] }
/** Curve fitting (Schneider, etc). */
export interface CurveFitter { fit(points: Point[], maxError: number, cornerAngle: number): SubPath }
/** Topology preservation (shared boundaries, no gaps/overlaps between regions). */
export interface TopologyGuard { enforce(paths: SubPath[][]): SubPath[][] }

export type ModuleState = "active" | "partial" | "pending";
export const MODULE_STATUS: { name: string; state: ModuleState; note: string }[] = [
  { name: "Color quantization", state: "active", note: "k-means in Oklab or sRGB + ΔE palette merge" },
  { name: "Region merging", state: "partial", note: "Small connected components (< R²) merged into neighbour" },
  { name: "Curve fitting", state: "active", note: "RDP/VW corner detection + Schneider cubic fitting" },
  { name: "Primitive recognition", state: "partial", note: "Circle + axis-aligned ellipse (no rotated conics yet)" },
  { name: "Topology preservation", state: "partial", note: "Only via Stacked Layers; flat mode may show hairlines" },
  { name: "Stroke extraction", state: "pending", note: "Contract defined, no implementation" },
  { name: "Centerline extraction", state: "pending", note: "Contract defined, no implementation" },
  { name: "Shape reconstruction", state: "pending", note: "Contract defined, no implementation" },
];
