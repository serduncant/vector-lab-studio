import { useRef } from "react";
import { useVectorStore } from "@/store/vectorStore";

/** Before/after curtain. Left = original raster, right = SVG. */
export function SplitViewer({ raster, svg }: { raster: string; svg: string }) {
  const split = useVectorStore((s) => s.split);
  const zoom = useVectorStore((s) => s.transform.zoom);
  const set = useVectorStore((s) => s.set);
  const ref = useRef<HTMLDivElement>(null);
  const move = (clientX: number) => {
    const r = ref.current?.getBoundingClientRect();
    if (r) set({ split: Math.max(0, Math.min(1, (clientX - r.left) / r.width)) });
  };
  return (
    <div ref={ref} className="absolute inset-0">
      <img src={raster} alt="Original" draggable={false} className="absolute inset-0 h-full w-full" style={{ imageRendering: zoom > 3 ? "pixelated" : "auto" }} />
      <img src={svg} alt="SVG" draggable={false} className="absolute inset-0 h-full w-full" style={{ clipPath: `inset(0 0 0 ${split * 100}%)` }} />
      <div className="absolute inset-y-0 z-10 cursor-ew-resize bg-exec" style={{ left: `${split * 100}%`, width: 2 / zoom, transform: "translateX(-50%)" }}
        onPointerDown={(e) => { e.stopPropagation(); (e.target as HTMLElement).setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { if (e.buttons) { e.stopPropagation(); move(e.clientX); } }}>
        <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center rounded-full border border-exec bg-card px-2 py-1 font-mono text-[10px] text-foreground"
          style={{ transform: `translate(-50%,-50%) scale(${1 / zoom})` }}>
          ORIG ◂▸ SVG
        </div>
      </div>
    </div>
  );
}
