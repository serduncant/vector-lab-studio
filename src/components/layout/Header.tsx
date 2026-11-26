import { ChevronDown, Download, Hexagon, Loader2, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PresetSelector } from "@/components/controls/PresetSelector";
import { useVectorization } from "@/hooks/useVectorization";
import { downloadPng, downloadSvg } from "@/lib/export/download";
import { useVectorStore } from "@/store/vectorStore";

export function Header() {
  const { run, status, progress, stage } = useVectorization();
  const source = useVectorStore((s) => s.source);
  const outputs = useVectorStore((s) => s.outputs);
  const result = useVectorStore((s) => s.result);
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (!menuRef.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  const base = (source?.name ?? "vector").replace(/\.[^.]+$/, "");
  const running = status === "running";

  return (
    <header className="flex h-14 shrink-0 items-center gap-4 border-b border-border bg-card px-4">
      <div className="flex items-center gap-2.5">
        <Hexagon className="h-6 w-6 text-exec" strokeWidth={2.2} />
        <span className="font-mono text-sm font-bold tracking-[0.2em]">VECTOR LAB</span>
        <span className="flex items-center gap-1.5 rounded-full border border-metric/30 bg-metric/10 px-2 py-0.5 font-mono text-[10px] text-metric">
          <span className="h-1.5 w-1.5 rounded-full bg-metric" /> Client-Side Engine
        </span>
      </div>
      <div className="ml-auto flex items-center gap-2">
        <PresetSelector />
        <button type="button" onClick={() => run()} disabled={!source || running}
          className="relative flex h-8 min-w-36 items-center justify-center gap-2 overflow-hidden rounded-md bg-exec px-4 text-xs font-semibold text-exec-foreground transition-opacity hover:opacity-90 disabled:opacity-50">
          {running && <span className="absolute inset-y-0 left-0 bg-foreground/15 transition-all" style={{ width: `${progress * 100}%` }} />}
          <span className="relative flex items-center gap-2">
            {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
            {running ? `${Math.round(progress * 100)}% · ${stage}` : "Vectorizar"}
          </span>
        </button>
        <div className="relative" ref={menuRef}>
          <button type="button" disabled={!outputs} onClick={() => setOpen((o) => !o)}
            className="flex h-8 items-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-medium hover:bg-muted disabled:opacity-40">
            <Download className="h-3.5 w-3.5" /> Exportar SVG <ChevronDown className="h-3 w-3" />
          </button>
          {open && outputs && result && (
            <div className="absolute right-0 top-10 z-50 w-56 overflow-hidden rounded-md border border-border bg-popover p-1 shadow-xl">
              {[
                { label: "SVG Optimizado", size: outputs.optBytes, act: () => downloadSvg(outputs.optimized, `${base}.svg`) },
                { label: "SVG Crudo", size: outputs.rawBytes, act: () => downloadSvg(outputs.raw, `${base}.raw.svg`) },
                { label: `PNG (${result.sourceWidth}×${result.sourceHeight})`, act: () => downloadPng(outputs.url, result.sourceWidth, result.sourceHeight, `${base}.png`) },
              ].map((i) => (
                <button key={i.label} type="button" onClick={() => { i.act(); setOpen(false); }}
                  className="flex w-full items-center justify-between rounded px-2.5 py-2 text-left text-xs hover:bg-muted">
                  {i.label}
                  {i.size !== undefined && <span className="font-mono text-[10px] text-metric">{(i.size / 1024).toFixed(1)} KB</span>}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
