import { useVectorStore } from "@/store/vectorStore";
import { Section, Segmented, SliderRow, ToggleRow } from "./primitives";

export function SegmentControls() {
  const p = useVectorStore((s) => s.params);
  const setParam = useVectorStore((s) => s.setParam);
  return (
    <Section title="Segmentación & Estructura">
      <Segmented label="Algoritmo" value={p.segmentation} onChange={(v) => setParam("segmentation", v)}
        options={[
          { value: "trapped-ball", label: "Regiones planas", badge: "trapped-ball lite" },
          { value: "stacked-layers", label: "Capas apiladas", badge: "sin huecos" },
          { value: "mobilesam-webgpu", label: "MobileSAM", disabled: true, badge: "WebGPU · pendiente" },
        ]} />
      <SliderRow label="Radio R (fusión de regiones)" value={p.ballRadius} min={1} max={25} format={(v) => `${v}px`}
        onChange={(v) => setParam("ballRadius", v)} hint={`Regiones con área < ${p.ballRadius * p.ballRadius}px² se fusionan con su vecina dominante.`} />
      <ToggleRow label="Centerline / Eje central" badge="módulo pendiente" checked={false} disabled onChange={() => {}}
        hint="Contrato CenterlineExtractor definido; sin implementación en el motor V1." />
      <SliderRow label="Umbral de grosor de trazo" value={p.strokeThreshold} min={1} max={20} disabled format={(v) => `${v}px`}
        onChange={(v) => setParam("strokeThreshold", v)} />
    </Section>
  );
}
