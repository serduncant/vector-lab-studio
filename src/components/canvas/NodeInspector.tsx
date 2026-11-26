import { useMemo } from "react";
import { useVectorStore } from "@/store/vectorStore";

const MAX_NODES = 8000;

/** Overlays anchors (squares) and Bézier handles on the vector result. */
export function NodeInspector() {
  const result = useVectorStore((s) => s.result);
  const zoom = useVectorStore((s) => s.transform.zoom);
  const data = useMemo(() => {
    if (!result) return null;
    const anchors: number[] = [], handles: string[] = [];
    outer: for (const p of result.paths) for (const sp of p.subpaths) {
      let cur = sp.start;
      anchors.push(cur.x, cur.y);
      for (const s of sp.segments) {
        if (s.type === "C") handles.push(`M${cur.x} ${cur.y}L${s.c1.x} ${s.c1.y}M${s.to.x} ${s.to.y}L${s.c2.x} ${s.c2.y}`);
        anchors.push(s.to.x, s.to.y);
        cur = s.to;
        if (anchors.length / 2 > MAX_NODES) break outer;
      }
    }
    return { anchors, handles: handles.join(""), capped: anchors.length / 2 > MAX_NODES };
  }, [result]);
  if (!result || !data) return null;
  const r = 2.5 / zoom;
  let d = "";
  for (let i = 0; i < data.anchors.length; i += 2) {
    const x = data.anchors[i]!, y = data.anchors[i + 1]!;
    d += `M${x - r} ${y - r}h${2 * r}v${2 * r}h${-2 * r}z`;
  }
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" viewBox={`0 0 ${result.width} ${result.height}`}>
      <path d={data.handles} className="stroke-exec" strokeWidth={1} fill="none" vectorEffect="non-scaling-stroke" opacity={0.8} />
      <path d={d} className="fill-background stroke-metric" strokeWidth={1} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
