import { Layers, Palette, Spline, Wand2 } from "lucide-react";
import { useState } from "react";
import { ColorControls } from "@/components/controls/ColorControls";
import { CurveControls } from "@/components/controls/CurveControls";
import { SegmentControls } from "@/components/controls/SegmentControls";
import { SvgoControls } from "@/components/controls/SvgoControls";
import { MODULE_STATUS } from "@/lib/engine/modules";
import { PRESETS } from "@/lib/engine/presets";
import { cn } from "@/lib/utils";
import { useVectorStore } from "@/store/vectorStore";

const TABS = [
  { id: "color", icon: Palette, label: "Color", C: ColorControls },
  { id: "seg", icon: Layers, label: "Segm.", C: SegmentControls },
  { id: "curve", icon: Spline, label: "Curvas", C: CurveControls },
  { id: "svgo", icon: Wand2, label: "SVGO", C: SvgoControls },
] as const;

export function Sidebar() {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("color");
  const preset = useVectorStore((s) => s.preset);
  const status = useVectorStore((s) => s.status);
  const error = useVectorStore((s) => s.error);
  const result = useVectorStore((s) => s.result);
  const params = useVectorStore((s) => s.params);
  const runParams = useVectorStore((s) => s.runParams);
  const strip = (x: typeof params) => JSON.stringify({ ...x, svgo: 0, precision: 0 });
  const stale = !!result && status === "done" && !!runParams && strip(params) !== strip(runParams);
  const Active = TABS.find((t) => t.id === tab)!.C;
  return (
    <aside className="flex w-[360px] shrink-0 flex-col border-r border-border bg-card">
      <div className="grid grid-cols-4 border-b border-border">
        {TABS.map((t) => (
          <button key={t.id} type="button" onClick={() => setTab(t.id)}
            className={cn("flex flex-col items-center gap-1 border-b-2 py-2.5 text-[11px] transition-colors",
              tab === t.id ? "border-exec text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
            <t.icon className="h-4 w-4" />{t.label}
          </button>
        ))}
      </div>
      <div className="flex-1 space-y-6 overflow-y-auto p-5">
        {preset !== "custom" && (
          <p className="rounded-md border border-border bg-background/50 p-2.5 text-[11px] leading-snug text-muted-foreground">
            <span className="text-foreground">{PRESETS[preset].label}:</span> {PRESETS[preset].description}
          </p>
        )}
        <Active key={tab} />
        {stale && tab !== "svgo" && <p className="text-[11px] text-muted-foreground">Pulsa <span className="text-exec">Vectorizar</span> para aplicar cambios de parámetros.</p>}
        {error && <p className="rounded-md border border-destructive/50 bg-destructive/10 p-2 text-xs text-destructive">{error}</p>}
        <div className="space-y-2 border-t border-border pt-5">
          <h3 className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Módulos del motor V1</h3>
          <ul className="space-y-1.5">
            {MODULE_STATUS.map((m) => (
              <li key={m.name} className="flex items-start gap-2 text-[11px]" title={m.note}>
                <span className={cn("mt-1 h-1.5 w-1.5 shrink-0 rounded-full", m.state === "active" ? "bg-metric" : m.state === "partial" ? "bg-heat-mid" : "bg-muted-foreground/40")} />
                <span className="text-foreground/80">{m.name}</span>
                <span className="ml-auto font-mono text-[9px] uppercase text-muted-foreground">{m.state}</span>
              </li>
            ))}
          </ul>
          <p className="text-[10px] leading-snug text-muted-foreground">El motor V1 cuantiza colores y traza contornos con ajuste Bézier. No es reconstrucción semántica.</p>
        </div>
      </div>
    </aside>
  );
}
