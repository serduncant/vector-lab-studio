import { useVectorStore } from "@/store/vectorStore";
import { Section, Segmented, SliderRow, ToggleRow } from "./primitives";

export function CurveControls() {
  const p = useVectorStore((s) => s.params);
  const setParam = useVectorStore((s) => s.setParam);
  return (
    <Section title="Curvas & Geometría">
      <Segmented label="Simplificación (detección de esquinas)" value={p.simplify} onChange={(v) => setParam("simplify", v)}
        options={[{ value: "visvalingam", label: "Visvalingam-Whyatt" }, { value: "rdp", label: "Ramer-Douglas-Peucker" }]} />
      <SliderRow label="Error máx. Schneider" value={p.maxFitError} min={0.1} max={5} step={0.1} format={(v) => `${v.toFixed(1)}px`}
        onChange={(v) => setParam("maxFitError", v)} />
      <SliderRow label="Ángulo de esquina α_max" value={p.cornerAngle} min={0} max={180} format={(v) => `${v}°`}
        onChange={(v) => setParam("cornerAngle", v)} hint="Vértices con ángulo interior ≤ α_max se conservan como esquinas vivas (nunca se suavizan)." />
      <ToggleRow label="Primitivas canónicas" checked={p.detectPrimitives} onChange={(v) => setParam("detectPrimitives", v)}
        hint="Círculos y elipses alineadas a ejes por mínimos cuadrados. Elipses rotadas (Fitzgibbon completo): pendiente." />
    </Section>
  );
}
