import type { Point, SimplifyAlgorithm } from "../engine/types";
import { segDist } from "./vec";

/** Ramer-Douglas-Peucker on an open polyline. Endpoints always kept. */
export function rdpKeep(pts: Point[], eps: number): boolean[] {
  const n = pts.length;
  const keep = new Array<boolean>(n).fill(false);
  if (n === 0) return keep;
  keep[0] = keep[n - 1] = true;
  const stack: [number, number][] = [[0, n - 1]];
  while (stack.length) {
    const [lo, hi] = stack.pop()!;
    let maxD = -1, idx = -1;
    for (let i = lo + 1; i < hi; i++) {
      const d = segDist(pts[i]!, pts[lo]!, pts[hi]!);
      if (d > maxD) { maxD = d; idx = i; }
    }
    if (idx >= 0 && maxD > eps) {
      keep[idx] = true;
      stack.push([lo, idx], [idx, hi]);
    }
  }
  return keep;
}

const triArea = (a: Point, b: Point, c: Point) => Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / 2;

/** Visvalingam-Whyatt on an open polyline: removes points with effective area < threshold. */
export function vwKeep(pts: Point[], areaThreshold: number): boolean[] {
  const n = pts.length;
  const keep = new Array<boolean>(n).fill(true);
  if (n < 3) return keep;
  const prev = new Int32Array(n), next = new Int32Array(n), area = new Float64Array(n);
  const heap: [number, number][] = [];
  const push = (item: [number, number]) => {
    heap.push(item);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p]![0] <= heap[i]![0]) break;
      [heap[p], heap[i]] = [heap[i]!, heap[p]!];
      i = p;
    }
  };
  const pop = (): [number, number] => {
    const top = heap[0]!;
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < heap.length && heap[l]![0] < heap[m]![0]) m = l;
        if (r < heap.length && heap[r]![0] < heap[m]![0]) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i]!, heap[m]!];
        i = m;
      }
    }
    return top;
  };
  for (let i = 0; i < n; i++) { prev[i] = i - 1; next[i] = i + 1; }
  for (let i = 1; i < n - 1; i++) { area[i] = triArea(pts[i - 1]!, pts[i]!, pts[i + 1]!); push([area[i]!, i]); }
  while (heap.length) {
    const [a, i] = pop();
    if (!keep[i] || a !== area[i]) continue;
    if (a >= areaThreshold) break;
    keep[i] = false;
    const p = prev[i]!, q = next[i]!;
    next[p] = q; prev[q] = p;
    for (const j of [p, q]) {
      if (j > 0 && j < n - 1) {
        area[j] = Math.max(a, triArea(pts[prev[j]!]!, pts[j]!, pts[next[j]!]!));
        push([area[j]!, j]);
      }
    }
  }
  return keep;
}

/** Simplify a closed loop; returns sorted indices of kept vertices. */
export function simplifyClosed(pts: Point[], eps: number, algo: SimplifyAlgorithm): number[] {
  const n = pts.length;
  if (n < 4) return pts.map((_, i) => i);
  const p0 = pts[0]!;
  let far = 1, fd = -1;
  for (let i = 1; i < n; i++) {
    const d = (pts[i]!.x - p0.x) ** 2 + (pts[i]!.y - p0.y) ** 2;
    if (d > fd) { fd = d; far = i; }
  }
  const run = (a: Point[]) => (algo === "rdp" ? rdpKeep(a, eps) : vwKeep(a, eps * eps));
  const A = pts.slice(0, far + 1);
  const B = [...pts.slice(far), p0];
  const ka = run(A), kb = run(B);
  const out: number[] = [];
  ka.forEach((k, i) => k && out.push(i));
  kb.forEach((k, i) => { const idx = far + i; if (k && i > 0 && idx < n) out.push(idx); });
  return out;
}
