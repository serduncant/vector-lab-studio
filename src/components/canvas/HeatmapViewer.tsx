import { useVectorStore } from "@/store/vectorStore";

export function HeatmapViewer({ raster }: { raster: string }) {
  const metrics = useVectorStore((s) => s.metrics);
  return (
    <>
      <img src={raster} alt="" draggable={false} className="absolute inset-0 h-full w-full opacity-30 grayscale" />
      {metrics && <img src={metrics.heatmapUrl} alt="Mapa de calor ΔE" draggable={false} className="absolute inset-0 h-full w-full" style={{ imageRendering: "pixelated" }} />}
    </>
  );
}

export function HeatmapLegend() {
  const metrics = useVectorStore((s) => s.metrics);
  return (
    <div className="absolute bottom-4 right-4 z-20 w-56 rounded-md border border-border bg-card/95 p-3 font-mono text-[10px] backdrop-blur">
      <div className="mb-1.5 flex justify-between text-muted-foreground"><span>ΔE Oklab</span><span>{metrics ? `max ${metrics.max.toFixed(1)}` : "calculando…"}</span></div>
      <div className="h-2 rounded bg-gradient-to-r from-transparent via-heat-mid to-heat-hi" />
      <div className="mt-1 flex justify-between text-muted-foreground"><span>&lt;1</span><span>7.5</span><span>≥15</span></div>
    </div>
  );
}
