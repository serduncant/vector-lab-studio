import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function SliderRow({ label, value, min, max, step = 1, onChange, format, disabled, hint }: {
  label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void;
  format?: (v: number) => string; disabled?: boolean; hint?: string;
}) {
  return (
    <label className={cn("block space-y-1.5", disabled && "opacity-40")}>
      <div className="flex items-baseline justify-between text-xs">
        <span className="text-foreground/90">{label}</span>
        <span className="font-mono text-metric">{format ? format(value) : value}</span>
      </div>
      <input type="range" className="vl-range w-full" min={min} max={max} step={step} value={value} disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))} />
      {hint && <p className="text-[11px] leading-snug text-muted-foreground">{hint}</p>}
    </label>
  );
}

export function ToggleRow({ label, checked, onChange, disabled, hint, badge }: {
  label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; hint?: string; badge?: string;
}) {
  return (
    <div className={cn("space-y-1", disabled && "opacity-50")}>
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-xs text-foreground/90">
          {label}
          {badge && <span className="rounded border border-border px-1.5 py-px font-mono text-[9px] uppercase tracking-wide text-muted-foreground">{badge}</span>}
        </span>
        <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled}
          onClick={() => onChange(!checked)}
          className={cn("relative h-5 w-9 shrink-0 rounded-full border border-border transition-colors", checked ? "bg-exec" : "bg-muted")}>
          <span className={cn("absolute top-0.5 h-3.5 w-3.5 rounded-full bg-foreground transition-transform", checked ? "translate-x-4" : "translate-x-0.5")} />
        </button>
      </div>
      {hint && <p className="text-[11px] leading-snug text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function Segmented<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: { value: T; label: string; disabled?: boolean; badge?: string }[]; onChange: (v: T) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="text-xs text-foreground/90">{label}</div>
      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${Math.min(options.length, 3)}, minmax(0,1fr))` }}>
        {options.map((o) => (
          <button key={o.value} type="button" disabled={o.disabled} onClick={() => onChange(o.value)}
            title={o.badge}
            className={cn("rounded-md border px-2 py-1.5 text-[11px] leading-tight transition-colors disabled:cursor-not-allowed disabled:opacity-40",
              value === o.value ? "border-exec bg-exec/15 text-foreground" : "border-border bg-background/40 text-muted-foreground hover:text-foreground")}>
            {o.label}
            {o.badge && <span className="block font-mono text-[9px] uppercase text-muted-foreground">{o.badge}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <h3 className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}
