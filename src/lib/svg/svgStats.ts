/** Metrics computed from the actual SVG markup (not from engine internals). */
const PER: Record<string, number> = { m: 2, l: 2, t: 2, h: 1, v: 1, c: 6, s: 4, q: 4, a: 7 };

export function countNodesInPathData(d: string): number {
  let nodes = 0;
  const re = /([MmLlHhVvCcSsQqTtAaZz])([^MmLlHhVvCcSsQqTtAaZz]*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(d))) {
    const per = PER[m[1]!.toLowerCase()];
    if (!per) continue;
    const nums = m[2]!.match(/-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) ?? [];
    nodes += Math.floor(nums.length / per);
  }
  return nodes;
}

export function svgStats(svg: string) {
  const ds = [...svg.matchAll(/<path\b[^>]*\sd="([^"]*)"/g)].map((m) => m[1]!);
  return {
    pathCount: ds.length,
    nodeCount: ds.reduce((s, d) => s + countNodesInPathData(d), 0),
    bytes: new TextEncoder().encode(svg).length,
  };
}
