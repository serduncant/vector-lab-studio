import { useVectorStore } from "@/store/vectorStore";
import { Section, Segmented, SliderRow } from "./primitives";

export function ColorControls() {
  const p = useVectorStore((s) => s.params);
  const setParam = useVectorStore((s) => s.setParam);
  const palette = useVectorStore((s) => s.result?.palette);
  return (
    <Section title="Color & Oklch+">
      <SliderRow label="Colores (k-means)" value={p.colors} min={2} max={64} onChange={(v) => setParam("colors", v)} />
      <Segmented label="Espacio de cuantización" value={p.colorSpace} onChange={(v) => setParam("colorSpace", v)}
        options={[{ value: "oklab", label: "Oklch+ (perceptual)" }, { value: "srgb", label: "sRGB" }]} />
      <SliderRow label="Tolerancia ΔE Oklab" value={p.deltaETolerance} min={0.5} max={20} step={0.5} format={(v) => v.toFixed(1)}
        onChange={(v) => setParam("deltaETolerance", v)} hint="Colores de la paleta más cercanos que este ΔE se fusionan." />
      {palette && (
        <div className="space-y-1.5">
          <div className="text-xs text-muted-foreground">Paleta resultante · <span className="font-mono text-metric">{palette.length}</span></div>
          <div className="flex flex-wrap gap-1">
            {palette.map((c) => <span key={c} title={c} className="h-5 w-5 rounded border border-border" style={{ background: c }} />)}
          </div>
        </div>
      )}
    </Section>
  );
}
