# VECTOR LAB — Engine guide (for continuation in Antigravity IDE)

## Contract
`VectorizationPipeline.vectorize(input: RasterInput, params: VectorizationParams, onProgress?, signal?) => Promise<VectorizationResult>`
(types in `src/lib/engine/types.ts`). Results are structured paths (`SVGPath → SubPath → Segment L|C|A`);
SVG text is produced by `src/lib/svg/serialize.ts` / `svgoRunner.ts`, so any engine gets optimization,
node inspector, metrics and export for free.

## Plugging a new engine
1. Create a worker that loads your WASM (Potrace, VTracer, Trazor) and answers `WorkerRequest` with `WorkerResponse`.
2. `registerPipelineFactory(() => new WorkerBridgePipeline(info, () => new Worker(new URL('./myEngine.worker.ts', import.meta.url), { type: 'module' })))` in `src/lib/engine/index.ts`.

## V1 local engine (`localPipelineStub.ts`) — what it really does
1. k-means quantization in Oklab or sRGB (deterministic farthest-point seeding).
2. Palette merge: clusters with ΔE_ok < tolerance (union-find, area-weighted).
3. Region merging: connected components with area < R² join their dominant neighbour.
4. Pixel-boundary contour tracing per colour (flat) or cumulative masks (stacked layers, gap-free).
5. Corner detection on an RDP/VW-simplified polygon (interior angle ≤ α_max kept sharp).
6. Schneider cubic fitting between corners; near-straight cubics emitted as lines.
7. Primitive recognition: Kåsa circle and axis-aligned ellipse fits → arc commands.

Limitations: no stroke/centerline extraction, no occlusion-aware shape reconstruction, no shared-boundary
topology in flat mode, working resolution capped at 800px. Contracts for those modules: `modules/index.ts`.

## Metrics
ΔE: optimized SVG rasterized at the working resolution, both images composited on white, per-pixel Oklab ΔE×100.
Nodes/paths/bytes: parsed from the optimized SVG string (`svgStats.ts`).
