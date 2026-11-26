import { useEffect } from "react";
import { deltaEOk, rgbToOklab } from "@/lib/color/oklabMath";
import type { RasterInput } from "@/lib/engine/types";
import { useVectorStore, type DeltaEMetrics } from "@/store/vectorStore";

/**
 * ΔE_ok between the original raster and the optimized SVG rasterized at the exact
 * same working resolution and alignment. Both are composited over white.
 */
export async function computeDeltaE(raster: RasterInput, svgUrl: string): Promise<DeltaEMetrics> {
  const { width: W, height: H, data: o } = raster;
  const img = new Image();
  img.src = svgUrl;
  await img.decode();
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, W, H);
  ctx.drawImage(img, 0, 0, W, H);
  const v = ctx.getImageData(0, 0, W, H).data;
  const heat = ctx.createImageData(W, H);
  const A = [0, 0, 0], B = [0, 0, 0];
  const hist = new Uint32Array(201);
  let sum = 0, max = 0;
  const N = W * H;
  for (let i = 0; i < N; i++) {
    const k = i * 4, a = o[k + 3]! / 255;
    rgbToOklab(Math.round(o[k]! * a + 255 * (1 - a)), Math.round(o[k + 1]! * a + 255 * (1 - a)), Math.round(o[k + 2]! * a + 255 * (1 - a)), A);
    rgbToOklab(v[k]!, v[k + 1]!, v[k + 2]!, B);
    const d = deltaEOk(A[0]!, A[1]!, A[2]!, B[0]!, B[1]!, B[2]!);
    sum += d;
    if (d > max) max = d;
    hist[Math.min(200, Math.floor(d * 2))]!++;
    const t = Math.min(1, d / 15);
    // amber (low) -> rose (high)
    heat.data[k] = 245 - 1 * t;
    heat.data[k + 1] = Math.round(158 - 95 * t);
    heat.data[k + 2] = Math.round(11 + 83 * t);
    heat.data[k + 3] = d < 1 ? 0 : Math.round(70 + 185 * t);
  }
  let acc = 0, p95 = 0;
  for (let b = 0; b <= 200; b++) { acc += hist[b]!; if (acc >= N * 0.95) { p95 = b / 2; break; } }
  ctx.putImageData(heat, 0, 0);
  return { mean: sum / N, p95, max, heatmapUrl: c.toDataURL() };
}

export function useDeltaE() {
  const url = useVectorStore((s) => s.outputs?.url);
  const source = useVectorStore((s) => s.source);
  useEffect(() => {
    if (!url || !source) return;
    let alive = true;
    computeDeltaE(source.raster, url).then((m) => alive && useVectorStore.setState({ metrics: m })).catch(() => {});
    return () => { alive = false; };
  }, [url, source]);
}
