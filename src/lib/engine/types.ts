/**
 * VECTOR LAB engine contract. Every engine (local V1, Potrace/VTracer WASM, WebGPU)
 * consumes RasterInput + VectorizationParams and returns VectorizationResult.
 * The UI only depends on these types, never on a concrete engine.
 */
export type ColorSpace = "oklab" | "srgb";
export type SegmentationAlgorithm = "trapped-ball" | "stacked-layers" | "mobilesam-webgpu";
export type SimplifyAlgorithm = "visvalingam" | "rdp";

export interface SvgoOptions {
  cleanupNumericValues: boolean;
  mergePaths: boolean;
  convertPathData: boolean;
}

export interface VectorizationParams {
  /** Palette size before perceptual merging (2-64). */
  colors: number;
  colorSpace: ColorSpace;
  /** Clusters closer than this ΔE_ok are merged (0.5-20). */
  deltaETolerance: number;
  segmentation: SegmentationAlgorithm;
  /** Region radius R (px): regions with area < R² are merged into neighbours. */
  ballRadius: number;
  centerline: boolean;
  strokeThreshold: number;
  simplify: SimplifyAlgorithm;
  /** Schneider max fitting error in px (0.1-5). */
  maxFitError: number;
  /** Vertices with interior angle <= this (deg) are preserved as sharp corners. */
  cornerAngle: number;
  detectPrimitives: boolean;
  svgo: SvgoOptions;
  /** Decimal precision for optimized output (0-4). */
  precision: number;
}

export interface Point {
  x: number;
  y: number;
}

export type Segment =
  | { type: "L"; to: Point }
  | { type: "C"; c1: Point; c2: Point; to: Point }
  | { type: "A"; rx: number; ry: number; largeArc: 0 | 1; sweep: 0 | 1; to: Point };

export interface SubPath {
  start: Point;
  segments: Segment[];
  primitive?: "circle" | "ellipse";
}

export interface SVGPath {
  id: string;
  fill: string;
  subpaths: SubPath[];
}

export interface RasterInput {
  /** Working (processing) resolution. */
  width: number;
  height: number;
  /** Original image resolution, used for the SVG width/height. */
  sourceWidth: number;
  sourceHeight: number;
  /** RGBA, length = width*height*4. */
  data: Uint8ClampedArray;
}

export interface EngineInfo {
  id: string;
  name: string;
  limitations: string[];
}

export interface VectorizationResult {
  width: number;
  height: number;
  sourceWidth: number;
  sourceHeight: number;
  paths: SVGPath[];
  palette: string[];
  stats: {
    primitiveCount: number;
    durationMs: number;
    stages: Record<string, number>;
  };
  engine: EngineInfo;
}

export type ProgressCallback = (stage: string, progress: number) => void;

export type WorkerRequest = { type: "vectorize"; id: number; input: RasterInput; params: VectorizationParams };
export type WorkerResponse =
  | { type: "progress"; id: number; stage: string; progress: number }
  | { type: "result"; id: number; result: VectorizationResult }
  | { type: "error"; id: number; message: string };
