import { useVectorStore } from "@/store/vectorStore";

function Item({ label, value, accent = true }: { label: string; value: string; accent?: boolean }) {
  return (
    <span className="flex items-center gap-1.5 whitespace-nowrap">
      <span className="text-muted-foreground">{label}</span>
      <span className={accent ? "text-metric" : "text-foreground"}>{value}</span>
    </span>
  );
}

export function StatusBar() {
  const { source, result, outputs, metrics, wallMs, status, transform } = useVectorStore();
  const dash = "—";
  const pct = outputs ? Math.round((1 - outputs.optBytes / outputs.rawBytes) * 100) : 0;
  return (
    <footer className="flex h-8 shrink-0 items-center gap-5 overflow-x-auto border-t border-border bg-card px-4 font-mono text-[11px]">
      <span className="flex items-center gap-1.5 text-metric"><span className="h-1.5 w-1.5 rounded-full bg-metric" />LOCAL · Web Worker</span>
      <Item label="ΔE̅ Oklab" value={metrics ? metrics.mean.toFixed(2) : outputs ? "…" : dash} />
      <Item label="P95" value={metrics ? metrics.p95.toFixed(1) : dash} />
      <Item label="<path>" value={outputs ? String(outputs.pathCount) : dash} />
      <Item label="Nodos" value={outputs ? outputs.nodeCount.toLocaleString() : dash} />
      <Item label="Primitivas" value={result ? String(result.stats.primitiveCount) : dash} />
      <Item label="SVG" value={outputs ? `${(outputs.optBytes / 1024).toFixed(1)} KB (−${pct}%)` : dash} />
      <Item label="Motor" value={result ? `${result.stats.durationMs.toFixed(0)} ms` : dash} />
      <Item label="Total" value={wallMs != null && status === "done" ? `${wallMs.toFixed(0)} ms` : dash} />
      <span className="ml-auto flex gap-5">
        <Item accent={false} label="Trabajo" value={source ? `${source.raster.width}×${source.raster.height}` : dash} />
        <Item accent={false} label="Zoom" value={`${Math.round(transform.zoom * 100)}%`} />
      </span>
    </footer>
  );
}
