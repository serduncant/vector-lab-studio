import { PRESETS, type PresetId } from "@/lib/engine/presets";
import { useVectorStore } from "@/store/vectorStore";

export function PresetSelector() {
  const preset = useVectorStore((s) => s.preset);
  const applyPreset = useVectorStore((s) => s.applyPreset);
  return (
    <select aria-label="Preset algorítmico" value={preset} onChange={(e) => applyPreset(e.target.value as PresetId)}
      className="h-8 rounded-md border border-border bg-card px-2 text-xs text-foreground outline-none focus:border-exec">
      {(Object.keys(PRESETS) as (keyof typeof PRESETS)[]).map((k) => <option key={k} value={k}>{PRESETS[k].label}</option>)}
      <option value="custom">Personalizado</option>
    </select>
  );
}
