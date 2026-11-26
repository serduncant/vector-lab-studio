import { useVectorStore } from "@/store/vectorStore";
import { Section, SliderRow, ToggleRow } from "./primitives";

export function SvgoControls() {
  const p = useVectorStore((s) => s.params);
  const setParam = useVectorStore((s) => s.setParam);
  const setSvgo = useVectorStore((s) => s.setSvgo);
  return (
    <Section title="Post-Procesado & SVGO">
      <p className="text-[11px] text-muted-foreground">Se aplica al instante sin re-vectorizar. La geometría se conserva salvo el redondeo elegido.</p>
      <ToggleRow label="cleanupNumericValues" checked={p.svgo.cleanupNumericValues} onChange={(v) => setSvgo("cleanupNumericValues", v)} />
      <ToggleRow label="mergePaths" checked={p.svgo.mergePaths} onChange={(v) => setSvgo("mergePaths", v)} hint="Une rutas consecutivas con el mismo relleno." />
      <ToggleRow label="convertPathData" checked={p.svgo.convertPathData} onChange={(v) => setSvgo("convertPathData", v)} hint="Coordenadas relativas y comandos h/v." />
      <SliderRow label="Precisión decimal" value={p.precision} min={0} max={4} disabled={!p.svgo.cleanupNumericValues}
        onChange={(v) => setParam("precision", v)} />
    </Section>
  );
}
