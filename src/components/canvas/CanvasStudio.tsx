import { Columns2, Eye, Flame, ImagePlus, Maximize, Minus, Plus, ScanLine, SplitSquareHorizontal } from "lucide-react";
import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { useCanvasTransform, zoomAt } from "@/hooks/useCanvasTransform";
import { runVectorization } from "@/hooks/useVectorization";
import { loadImage } from "@/lib/image/loadImage";
import { cn } from "@/lib/utils";
import { useVectorStore, type ViewMode } from "@/store/vectorStore";
import { Dropzone } from "./Dropzone";
import { HeatmapLegend, HeatmapViewer } from "./HeatmapViewer";
import { NodeInspector } from "./NodeInspector";
import { SplitViewer } from "./SplitViewer";

function Pane({ children, label }: { children: ReactNode; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const handlers = useCanvasTransform(ref);
  const { zoom, x, y } = useVectorStore((s) => s.transform);
  const source = useVectorStore((s) => s.source)!;
  const { width: W, height: H } = source.raster;
  return (
    <div ref={ref} {...handlers} className="vl-checker relative h-full flex-1 cursor-grab touch-none overflow-hidden active:cursor-grabbing">
      <div className="absolute left-0 top-0 shadow-2xl" style={{ width: W, height: H, transform: `translate(${x}px,${y}px) scale(${zoom})`, transformOrigin: "0 0" }}>
        {children}
      </div>
      {label && <span className="pointer-events-none absolute bottom-3 left-3 rounded bg-card/90 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">{label}</span>}
    </div>
  );
}

const MODES: { id: ViewMode; label: string; icon: typeof Eye }[] = [
  { id: "split", label: "Split", icon: SplitSquareHorizontal },
  { id: "side", label: "Side-by-Side", icon: Columns2 },
  { id: "ghost", label: "Ghost", icon: Eye },
  { id: "heatmap", label: "ΔE Heatmap", icon: Flame },
];

export function CanvasStudio() {
  const { source, outputs, view, nodeInspector, ghostOpacity, transform, status, set, setSource } = useVectorStore();
  const containerRef = useRef<HTMLDivElement>(null);

  const fit = useCallback(() => {
    const s = useVectorStore.getState().source;
    const el = containerRef.current;
    if (!s || !el) return;
    const panes = useVectorStore.getState().view === "side" ? 2 : 1;
    const cw = el.clientWidth / panes, ch = el.clientHeight;
    const z = Math.min(cw / s.raster.width, ch / s.raster.height) * 0.88;
    set({ transform: { zoom: z, x: (cw - s.raster.width * z) / 2, y: (ch - s.raster.height * z) / 2 } });
  }, [set]);

  const onFile = useCallback(async (b: Blob, name: string) => {
    if (!/^image\/(png|jpeg|webp)$/.test(b.type)) return;
    const img = await loadImage(b, name);
    setSource(img);
    requestAnimationFrame(fit);
    runVectorization();
  }, [fit, setSource]);

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const item = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith("image/"));
      const f = item?.getAsFile();
      if (f) onFile(f, f.name || "pasted.png");
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [onFile]);

  useEffect(() => { fit(); }, [view, fit]);

  const center = (factor: number) => {
    const el = containerRef.current;
    if (!el) return;
    const panes = view === "side" ? 2 : 1;
    zoomAt(el.clientWidth / panes / 2, el.clientHeight / 2, transform.zoom * factor);
  };

  if (!source) return <div ref={containerRef} className="relative flex-1 overflow-auto bg-background"><Dropzone onFile={onFile} /></div>;

  const svg = outputs?.url;
  const overlay = nodeInspector && <NodeInspector />;
  return (
    <div ref={containerRef} className="relative flex flex-1 overflow-hidden bg-background"
      onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) onFile(f, f.name); }}>
      {/* Toolbar */}
      <div className="absolute left-1/2 top-3 z-30 flex -translate-x-1/2 items-center gap-1 rounded-lg border border-border bg-card/95 p-1 shadow-xl backdrop-blur">
        {MODES.map((m) => (
          <button key={m.id} type="button" onClick={() => set({ view: m.id })} disabled={!svg}
            className={cn("flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] transition-colors disabled:opacity-40",
              view === m.id ? "bg-exec text-exec-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
            <m.icon className="h-3.5 w-3.5" />{m.label}
          </button>
        ))}
        <span className="mx-1 h-5 w-px bg-border" />
        <button type="button" onClick={() => set({ nodeInspector: !nodeInspector })} disabled={!svg} aria-pressed={nodeInspector}
          className={cn("flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] disabled:opacity-40",
            nodeInspector ? "bg-metric/20 text-metric" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
          <ScanLine className="h-3.5 w-3.5" />Nodos
        </button>
        {view === "ghost" && (
          <label className="ml-1 flex items-center gap-2 px-2 font-mono text-[10px] text-muted-foreground">
            opacidad
            <input type="range" className="vl-range w-24" min={0} max={1} step={0.01} value={ghostOpacity} onChange={(e) => set({ ghostOpacity: Number(e.target.value) })} />
            <span className="w-8 text-metric">{Math.round(ghostOpacity * 100)}%</span>
          </label>
        )}
      </div>
      {/* Zoom */}
      <div className="absolute bottom-4 left-4 z-30 flex items-center gap-0.5 rounded-lg border border-border bg-card/95 p-1 font-mono text-[11px] shadow-xl">
        <button type="button" aria-label="Alejar" onClick={() => center(1 / 1.25)} className="rounded p-1.5 hover:bg-muted"><Minus className="h-3.5 w-3.5" /></button>
        <span className="w-14 text-center">{Math.round(transform.zoom * 100)}%</span>
        <button type="button" aria-label="Acercar" onClick={() => center(1.25)} className="rounded p-1.5 hover:bg-muted"><Plus className="h-3.5 w-3.5" /></button>
        <button type="button" aria-label="Ajustar" onClick={fit} className="rounded p-1.5 hover:bg-muted"><Maximize className="h-3.5 w-3.5" /></button>
        <button type="button" aria-label="Nueva imagen" onClick={() => setSource(null)} className="rounded p-1.5 hover:bg-muted"><ImagePlus className="h-3.5 w-3.5" /></button>
      </div>
      {status === "running" && !svg && (
        <div className="absolute inset-0 z-20 flex items-center justify-center font-mono text-xs text-muted-foreground">Vectorizando en Web Worker…</div>
      )}

      {!svg ? (
        <Pane label="Original"><img src={source.url} alt="Original" draggable={false} className="absolute inset-0 h-full w-full opacity-60" /></Pane>
      ) : view === "split" ? (
        <Pane><SplitViewer raster={source.url} svg={svg} />{overlay}</Pane>
      ) : view === "side" ? (
        <>
          <Pane label="Original raster"><img src={source.url} alt="Original" draggable={false} className="absolute inset-0 h-full w-full" style={{ imageRendering: transform.zoom > 3 ? "pixelated" : "auto" }} /></Pane>
          <div className="w-px bg-border" />
          <Pane label="SVG vectorizado"><img src={svg} alt="SVG" draggable={false} className="absolute inset-0 h-full w-full" />{overlay}</Pane>
        </>
      ) : view === "ghost" ? (
        <Pane>
          <img src={source.url} alt="Original" draggable={false} className="absolute inset-0 h-full w-full" />
          <img src={svg} alt="SVG" draggable={false} className="absolute inset-0 h-full w-full" style={{ opacity: ghostOpacity }} />
          {overlay}
        </Pane>
      ) : (
        <><Pane><HeatmapViewer raster={source.url} />{overlay}</Pane><HeatmapLegend /></>
      )}
    </div>
  );
}
