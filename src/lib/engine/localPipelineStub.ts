/**
 * V1 local engine: perceptual color quantization + pixel-boundary contour tracing +
 * corner-preserving Schneider curve fitting. Produces real, editable SVG.
 *
 * HONEST LIMITATIONS: this is NOT semantic reconstruction. It traces quantized color
 * regions; it does not extract strokes, centerlines or occluded shapes. Those stages
 * have contracts in ./modules and are meant to be replaced by WASM/WebGPU engines.
 */
import { oklabToRgb, rgbToHex, rgbToOklab, deltaEOk } from "../color/oklabMath";
import { detectPrimitive } from "../geometry/primitives";
import { fitCubics } from "../geometry/schneider";
import { simplifyClosed } from "../geometry/simplify";
import { interiorAngle, norm, segDist, sub } from "../geometry/vec";
import type { EngineInfo, Point, ProgressCallback, RasterInput, SVGPath, Segment, SubPath, VectorizationParams, VectorizationResult } from "./types";

export const LOCAL_ENGINE_INFO: EngineInfo = {
  id: "local-quantize-contour-v1",
  name: "Local Quantize + Contour (V1)",
  limitations: [
    "Traza regiones de color cuantizado; no reconstruye formas ni trazos semánticamente.",
    "Centerline, extracción de trazos y MobileSAM aún no implementados.",
    "Modo plano: regiones adyacentes pueden mostrar micro-huecos (usa Capas Apiladas).",
    "Resolución de trabajo limitada a 800 px de lado mayor.",
  ],
};

interface Quantized { labels: Int32Array; lab: number[][]; count: number[] }

function quantize(input: RasterInput, k: number, space: "oklab" | "srgb"): Quantized {
  const { width: W, height: H, data } = input;
  const N = W * H;
  const feat = new Float32Array(N * 3);
  const opaque = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    const r = data[i * 4]!, g = data[i * 4 + 1]!, b = data[i * 4 + 2]!;
    opaque[i] = data[i * 4 + 3]! >= 128 ? 1 : 0;
    if (space === "oklab") rgbToOklab(r, g, b, feat, i * 3);
    else { feat[i * 3] = r / 255; feat[i * 3 + 1] = g / 255; feat[i * 3 + 2] = b / 255; }
  }
  const labels = new Int32Array(N).fill(-1);
  const samples: number[] = [];
  const step = Math.max(1, Math.floor(N / 25000));
  for (let i = 0; i < N; i += step) if (opaque[i]) samples.push(i);
  if (!samples.length) return { labels, lab: [], count: [] };
  k = Math.max(1, Math.min(k, samples.length));
  const C = new Float32Array(k * 3);
  const d2 = (i: number, c: number) => {
    const a = feat[i * 3]! - C[c * 3]!, b = feat[i * 3 + 1]! - C[c * 3 + 1]!, e = feat[i * 3 + 2]! - C[c * 3 + 2]!;
    return a * a + b * b + e * e;
  };
  // deterministic k-means++ (farthest-point) seeding
  const s0 = samples[Math.floor(samples.length / 2)]!;
  C.set(feat.subarray(s0 * 3, s0 * 3 + 3), 0);
  const dist = new Float32Array(samples.length).fill(Infinity);
  for (let c = 1; c < k; c++) {
    let best = 0, bd = -1;
    for (let s = 0; s < samples.length; s++) {
      const d = Math.min(dist[s]!, d2(samples[s]!, c - 1));
      dist[s] = d;
      if (d > bd) { bd = d; best = s; }
    }
    const idx = samples[best]!;
    C.set(feat.subarray(idx * 3, idx * 3 + 3), c * 3);
  }
  const nearest = (i: number) => {
    let bc = 0, bd = Infinity;
    for (let c = 0; c < k; c++) { const d = d2(i, c); if (d < bd) { bd = d; bc = c; } }
    return bc;
  };
  for (let it = 0; it < 12; it++) {
    const acc = new Float64Array(k * 4);
    for (const i of samples) {
      const c = nearest(i);
      acc[c * 4]! += feat[i * 3]!; acc[c * 4 + 1]! += feat[i * 3 + 1]!; acc[c * 4 + 2]! += feat[i * 3 + 2]!; acc[c * 4 + 3]! += 1;
    }
    let moved = 0;
    for (let c = 0; c < k; c++) {
      const n = acc[c * 4 + 3]!;
      if (!n) continue;
      for (let j = 0; j < 3; j++) { const v = acc[c * 4 + j]! / n; moved += Math.abs(v - C[c * 3 + j]!); C[c * 3 + j] = v; }
    }
    if (moved < 1e-5) break;
  }
  const count = new Array<number>(k).fill(0);
  for (let i = 0; i < N; i++) if (opaque[i]) { const c = nearest(i); labels[i] = c; count[c]!++; }
  const lab: number[][] = [];
  for (let c = 0; c < k; c++) {
    if (space === "oklab") lab.push([C[c * 3]!, C[c * 3 + 1]!, C[c * 3 + 2]!]);
    else lab.push(rgbToOklab(Math.round(C[c * 3]! * 255), Math.round(C[c * 3 + 1]! * 255), Math.round(C[c * 3 + 2]! * 255)) as number[]);
  }
  return { labels, lab, count };
}

/** Merge palette entries closer than `tol` ΔE_ok (union-find, area-weighted colour). */
function mergePalette(q: Quantized, tol: number): { labels: Int32Array; palette: string[] } {
  const k = q.lab.length;
  const parent = Array.from({ length: k }, (_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i]!)));
  const pairs: [number, number, number][] = [];
  for (let a = 0; a < k; a++) for (let b = a + 1; b < k; b++) {
    const A = q.lab[a]!, B = q.lab[b]!;
    const d = deltaEOk(A[0]!, A[1]!, A[2]!, B[0]!, B[1]!, B[2]!);
    if (d < tol) pairs.push([d, a, b]);
  }
  pairs.sort((x, y) => x[0] - y[0]);
  for (const [, a, b] of pairs) parent[find(a)] = find(b);
  const acc = new Map<number, number[]>();
  for (let c = 0; c < k; c++) {
    const r = find(c), w = q.count[c]!, L = q.lab[c]!;
    const s = acc.get(r) ?? [0, 0, 0, 0];
    s[0]! += L[0]! * w; s[1]! += L[1]! * w; s[2]! += L[2]! * w; s[3]! += w;
    acc.set(r, s);
  }
  const remap = new Int32Array(k).fill(-1);
  const palette: string[] = [];
  const rootIdx = new Map<number, number>();
  for (const [r, s] of acc) {
    if (!s[3]) continue;
    rootIdx.set(r, palette.length);
    const [R, G, B] = oklabToRgb(s[0]! / s[3]!, s[1]! / s[3]!, s[2]! / s[3]!);
    palette.push(rgbToHex(R, G, B));
  }
  for (let c = 0; c < k; c++) remap[c] = rootIdx.get(find(c)) ?? -1;
  const labels = q.labels.map((l) => (l < 0 ? -1 : remap[l]!));
  return { labels, palette };
}

/** Region merging: connected components with area < minArea join their dominant neighbour. */
function mergeSmallRegions(labels: Int32Array, W: number, H: number, minArea: number) {
  if (minArea <= 1) return;
  const N = W * H;
  const seen = new Uint8Array(N);
  const stack = new Int32Array(N);
  const comp: number[] = [];
  for (let s = 0; s < N; s++) {
    if (seen[s] || labels[s]! < 0) continue;
    const l = labels[s]!;
    comp.length = 0;
    let sp = 0;
    stack[sp++] = s; seen[s] = 1;
    while (sp) {
      const i = stack[--sp]!;
      comp.push(i);
      const x = i % W;
      const nb = [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W];
      for (const j of nb) if (j >= 0 && j < N && !seen[j] && labels[j] === l) { seen[j] = 1; stack[sp++] = j; }
    }
    if (comp.length >= minArea) continue;
    const votes = new Map<number, number>();
    for (const i of comp) {
      const x = i % W;
      const nb = [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W];
      for (const j of nb) if (j >= 0 && j < N) { const m = labels[j]!; if (m >= 0 && m !== l) votes.set(m, (votes.get(m) ?? 0) + 1); }
    }
    let best = -1, bv = 0;
    for (const [m, v] of votes) if (v > bv) { bv = v; best = m; }
    if (best >= 0) for (const i of comp) labels[i] = best;
  }
}

/** Trace pixel-boundary loops of a binary mask (inside on the right, y-down). */
export function traceMask(mask: Uint8Array, W: number, H: number, out1: Int32Array, out2: Int32Array): number[][] {
  const W1 = W + 1;
  const from: number[] = [], to: number[] = [], touched: number[] = [];
  const addE = (a: number, b: number) => {
    const e = from.length;
    from.push(a); to.push(b);
    if (out1[a]! < 0) { out1[a] = e; touched.push(a); } else out2[a] = e;
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (!mask[i]) continue;
    if (y === 0 || !mask[i - W]) addE(y * W1 + x, y * W1 + x + 1);
    if (x === W - 1 || !mask[i + 1]) addE(y * W1 + x + 1, (y + 1) * W1 + x + 1);
    if (y === H - 1 || !mask[i + W]) addE((y + 1) * W1 + x + 1, (y + 1) * W1 + x);
    if (x === 0 || !mask[i - 1]) addE((y + 1) * W1 + x, y * W1 + x);
  }
  const used = new Uint8Array(from.length);
  const dir = (e: number) => [(to[e]! % W1) - (from[e]! % W1), Math.floor(to[e]! / W1) - Math.floor(from[e]! / W1)] as const;
  const loops: number[][] = [];
  for (let e0 = 0; e0 < from.length; e0++) {
    if (used[e0]) continue;
    const loop: number[] = [];
    let e = e0;
    while (e >= 0 && !used[e]) {
      used[e] = 1;
      const v = from[e]!;
      loop.push(v % W1, Math.floor(v / W1));
      const w = to[e]!, a = out1[w]!, b = out2[w]!;
      if (b >= 0 && !used[a] && !used[b]) {
        const [ix, iy] = dir(e), [ax, ay] = dir(a);
        e = ix * ay - iy * ax > 0 ? a : b; // prefer right turn: keeps diagonal regions separate
      } else e = a >= 0 && !used[a] ? a : b >= 0 && !used[b] ? b : -1;
    }
    loops.push(loop);
  }
  for (const v of touched) { out1[v] = -1; out2[v] = -1; }
  return loops;
}

function smooth(P: Point[], passes: number): Point[] {
  let S = P;
  const n = P.length;
  for (let k = 0; k < passes; k++) {
    const prev = S;
    S = prev.map((p, i) => {
      const a = prev[(i - 1 + n) % n]!, c = prev[(i + 1) % n]!;
      return { x: 0.25 * a.x + 0.5 * p.x + 0.25 * c.x, y: 0.25 * a.y + 0.5 * p.y + 0.25 * c.y };
    });
  }
  return S;
}

function cubicsToSegments(pts: Point[], t1: Point, t2: Point, err: number): Segment[] {
  if (pts.length <= 2) return [{ type: "L", to: pts[pts.length - 1]! }];
  return fitCubics(pts, t1, t2, err).map((c) => {
    const flat = segDist(c.c1, c.p0, c.p3) < 0.08 && segDist(c.c2, c.p0, c.p3) < 0.08;
    return flat ? { type: "L", to: c.p3 } : { type: "C", c1: c.c1, c2: c.c2, to: c.p3 };
  });
}

function fitLoop(flat: number[], p: VectorizationParams): SubPath {
  const P: Point[] = [];
  for (let i = 0; i < flat.length; i += 2) P.push({ x: flat[i]!, y: flat[i + 1]! });
  const n = P.length;
  if (n < 8) return { start: P[0]!, segments: P.slice(1).map((to) => ({ type: "L" as const, to })) };

  const S = smooth(P, 2);
  const eps = Math.min(3, Math.max(0.75, p.maxFitError * 0.75));
  const poly = simplifyClosed(S, eps, p.simplify);
  const m = poly.length;
  const corners = poly.filter((idx, k) => interiorAngle(S[poly[(k - 1 + m) % m]!]!, S[idx]!, S[poly[(k + 1) % m]!]!) <= p.cornerAngle);

  if (!corners.length && p.detectPrimitives) {
    const prim = detectPrimitive(S, Math.max(0.45, p.maxFitError * 0.35), Math.max(1.2, p.maxFitError));
    if (prim) {
      const { cx, cy, rx, ry } = prim;
      return {
        start: { x: cx + rx, y: cy },
        primitive: prim.kind,
        segments: [
          { type: "A", rx, ry, largeArc: 1, sweep: 0, to: { x: cx - rx, y: cy } },
          { type: "A", rx, ry, largeArc: 1, sweep: 0, to: { x: cx + rx, y: cy } },
        ],
      };
    }
  }

  const tanAt = (i: number) => norm(sub(S[(i + 2) % n]!, S[(i - 2 + n) % n]!));
  const segments: Segment[] = [];
  if (!corners.length) {
    const h = Math.floor(n / 2);
    const runA = S.slice(0, h + 1);
    const runB = [...S.slice(h), S[0]!];
    segments.push(...cubicsToSegments(runA, tanAt(0), scaleNeg(tanAt(h)), p.maxFitError));
    segments.push(...cubicsToSegments(runB, tanAt(h), scaleNeg(tanAt(0)), p.maxFitError));
    return { start: S[0]!, segments };
  }
  for (let k = 0; k < corners.length; k++) {
    const a = corners[k]!, b = corners[(k + 1) % corners.length]!;
    const run: Point[] = [P[a]!];
    for (let i = (a + 1) % n; i !== b; i = (i + 1) % n) run.push(S[i]!);
    run.push(P[b]!);
    const q = Math.min(3, run.length - 1);
    const t1 = norm(sub(run[q]!, run[0]!));
    const t2 = norm(sub(run[run.length - 1 - q]!, run[run.length - 1]!));
    segments.push(...cubicsToSegments(run, t1, t2, p.maxFitError));
  }
  return { start: P[corners[0]!]!, segments };
}
const scaleNeg = (v: Point): Point => ({ x: -v.x, y: -v.y });

export function vectorizeSync(input: RasterInput, p: VectorizationParams, onProgress: ProgressCallback = () => {}): VectorizationResult {
  const t0 = performance.now();
  let ts = t0;
  const stages: Record<string, number> = {};
  const mark = (name: string) => { const now = performance.now(); stages[name] = now - ts; ts = now; };
  const { width: W, height: H } = input;

  onProgress("Cuantización de color", 0.05);
  const q = quantize(input, p.colors, p.colorSpace);
  mark("quantize");
  onProgress("Fusión de paleta ΔE", 0.25);
  const { labels, palette } = mergePalette(q, p.deltaETolerance);
  mark("paletteMerge");
  onProgress("Fusión de regiones", 0.3);
  mergeSmallRegions(labels, W, H, Math.round(p.ballRadius * p.ballRadius));
  mark("regionMerge");

  const counts = new Array<number>(palette.length).fill(0);
  for (const l of labels) if (l >= 0) counts[l]!++;
  const order = counts.map((c, i) => [c, i] as const).filter(([c]) => c > 0).sort((a, b) => b[0] - a[0]).map(([, i]) => i);
  const rank = new Int32Array(palette.length).fill(-1);
  order.forEach((l, i) => (rank[l] = i));

  const V = (W + 1) * (H + 1);
  const out1 = new Int32Array(V).fill(-1), out2 = new Int32Array(V).fill(-1);
  const mask = new Uint8Array(W * H);
  const stacked = p.segmentation === "stacked-layers";
  const paths: SVGPath[] = [];
  let primitiveCount = 0;
  order.forEach((label, oi) => {
    for (let i = 0; i < labels.length; i++) {
      const l = labels[i]!;
      mask[i] = l >= 0 && (stacked ? rank[l]! >= oi : l === label) ? 1 : 0;
    }
    const loops = traceMask(mask, W, H, out1, out2);
    const subpaths = loops.map((lp) => fitLoop(lp, p));
    primitiveCount += subpaths.filter((s) => s.primitive).length;
    paths.push({ id: `r${oi}`, fill: palette[label]!, subpaths });
    onProgress("Trazado y ajuste de curvas", 0.35 + (0.6 * (oi + 1)) / order.length);
  });
  mark("traceFit");

  return {
    width: W, height: H, sourceWidth: input.sourceWidth, sourceHeight: input.sourceHeight,
    paths, palette: order.map((l) => palette[l]!),
    stats: { primitiveCount, durationMs: performance.now() - t0, stages },
    engine: LOCAL_ENGINE_INFO,
  };
}
