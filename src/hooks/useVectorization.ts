import { useEffect } from "react";
import { getPipeline } from "@/lib/engine";
import { buildRawSvg, optimizeSvg } from "@/lib/svg/svgoRunner";
import { svgStats } from "@/lib/svg/svgStats";
import { useVectorStore } from "@/store/vectorStore";

let controller: AbortController | null = null;

export async function runVectorization() {
  const s = useVectorStore.getState();
  if (!s.source) return;
  controller?.abort();
  const c = (controller = new AbortController());
  s.set({ status: "running", progress: 0, stage: "Iniciando worker", error: null });
  const t = performance.now();
  const runParams = s.params;
  try {
    const result = await getPipeline().vectorize(s.source.raster, s.params, (stage, progress) => {
      if (!c.signal.aborted) useVectorStore.setState({ stage, progress });
    }, c.signal);
    if (c.signal.aborted) return;
    useVectorStore.setState({ result, status: "done", progress: 1, wallMs: performance.now() - t, metrics: null, runParams });
  } catch (e) {
    if (c.signal.aborted) return;
    useVectorStore.setState({ status: "error", error: e instanceof Error ? e.message : String(e) });
  }
}

export function useVectorization() {
  const status = useVectorStore((s) => s.status);
  const progress = useVectorStore((s) => s.progress);
  const stage = useVectorStore((s) => s.stage);
  return { run: runVectorization, status, progress, stage };
}

/** Derives raw + optimized SVG whenever the result or SVGO options change. */
export function useSvgOutputs() {
  const result = useVectorStore((s) => s.result);
  const svgo = useVectorStore((s) => s.params.svgo);
  const precision = useVectorStore((s) => s.params.precision);
  useEffect(() => {
    if (!result) { useVectorStore.setState({ outputs: null }); return; }
    const raw = buildRawSvg(result);
    const optimized = optimizeSvg(result, { ...svgo, precision });
    const rs = svgStats(raw), os = svgStats(optimized);
    const url = URL.createObjectURL(new Blob([optimized], { type: "image/svg+xml" }));
    useVectorStore.setState({ outputs: { raw, optimized, url, rawBytes: rs.bytes, optBytes: os.bytes, pathCount: os.pathCount, nodeCount: os.nodeCount } });
    return () => URL.revokeObjectURL(url);
  }, [result, svgo, precision]);
}
