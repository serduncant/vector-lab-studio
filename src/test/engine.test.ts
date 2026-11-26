import { describe, expect, it } from "vitest";
import { vectorizeSync } from "@/lib/engine/localPipelineStub";
import { PRESETS } from "@/lib/engine/presets";
import { optimizeSvg } from "@/lib/svg/svgoRunner";
import { countNodesInPathData, svgStats } from "@/lib/svg/svgStats";
import { deltaEOk, rgbToOklab } from "@/lib/color/oklabMath";

function raster(W: number, H: number, paint: (x: number, y: number) => [number, number, number]) {
  const data = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const [r, g, b] = paint(x, y);
    data.set([r, g, b, 255], (y * W + x) * 4);
  }
  return { width: W, height: H, sourceWidth: W, sourceHeight: H, data };
}

describe("engine", () => {
  it("ΔE is 0 for identical colours and ~100x Oklab distance otherwise", () => {
    const a = rgbToOklab(255, 255, 255), b = rgbToOklab(0, 0, 0);
    expect(deltaEOk(a[0]!, a[1]!, a[2]!, a[0]!, a[1]!, a[2]!)).toBe(0);
    expect(deltaEOk(a[0]!, a[1]!, a[2]!, b[0]!, b[1]!, b[2]!)).toBeCloseTo(100, 0);
  });

  it("counts nodes from real path data", () => {
    expect(countNodesInPathData("M0 0L10 0C1 2 3 4 5 6Z")).toBe(3);
    expect(countNodesInPathData("M0 0h10v10l-5 5z")).toBe(4);
  });

  it("vectorizes a red square on white into 2 regions with a sharp-cornered square", () => {
    const img = raster(40, 40, (x, y) => (x >= 10 && x < 30 && y >= 10 && y < 30 ? [255, 0, 0] : [255, 255, 255]));
    const res = vectorizeSync(img, { ...PRESETS.illustration.params, colors: 4 });
    expect(res.palette.length).toBe(2);
    const svg = optimizeSvg(res, { ...res.engine && PRESETS.illustration.params.svgo, precision: 2 });
    const stats = svgStats(svg);
    expect(stats.pathCount).toBe(2);
    // red square: 4 corners kept, no extra nodes
    const red = res.paths.find((p) => p.fill === "#ff0000")!;
    expect(red.subpaths[0]!.segments.length).toBe(4);
  });

  it("recognises a disc as a circle primitive", () => {
    const img = raster(80, 80, (x, y) => (Math.hypot(x + 0.5 - 40, y + 0.5 - 40) < 25 ? [0, 0, 0] : [255, 255, 255]));
    const res = vectorizeSync(img, PRESETS.lineart.params);
    expect(res.stats.primitiveCount).toBeGreaterThanOrEqual(1);
  });
});
