import { ImagePlus, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SAMPLES, renderSample } from "@/lib/image/samples";
import { cn } from "@/lib/utils";

export function Dropzone({ onFile }: { onFile: (b: Blob, name: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => {
    Promise.all(SAMPLES.map(async (s) => [s.id, URL.createObjectURL(await renderSample(s, 300, 240))] as const)).then((e) => setThumbs(Object.fromEntries(e)));
  }, []);
  return (
    <div className="flex h-full items-center justify-center p-8"
      onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f) onFile(f, f.name); }}>
      <div className="w-full max-w-2xl space-y-8">
        <button type="button" onClick={() => input.current?.click()}
          className={cn("flex w-full flex-col items-center gap-3 rounded-xl border-2 border-dashed p-12 transition-colors",
            over ? "border-exec bg-exec/10" : "border-border hover:border-exec/60")}>
          <ImagePlus className="h-10 w-10 text-exec" />
          <span className="text-sm font-medium">Arrastra una imagen, pégala (Ctrl+V) o haz clic</span>
          <span className="font-mono text-[11px] text-muted-foreground">PNG · JPG · WebP — se procesa 100% en tu navegador</span>
        </button>
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f, f.name); e.target.value = ""; }} />
        <div>
          <h3 className="mb-3 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Galería de muestras</h3>
          <div className="grid grid-cols-4 gap-3">
            {SAMPLES.map((s) => (
              <button key={s.id} type="button" disabled={!!busy}
                onClick={async () => { setBusy(s.id); onFile(await renderSample(s), `${s.id}.png`); setBusy(null); }}
                className="group overflow-hidden rounded-lg border border-border bg-card text-left transition-colors hover:border-exec">
                <div className="relative aspect-[5/4] bg-muted">
                  {thumbs[s.id] && <img src={thumbs[s.id]} alt={s.label} className="h-full w-full object-cover" />}
                  {busy === s.id && <Loader2 className="absolute inset-0 m-auto h-5 w-5 animate-spin" />}
                </div>
                <div className="px-2 py-1.5 text-[11px] text-muted-foreground group-hover:text-foreground">{s.label}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
