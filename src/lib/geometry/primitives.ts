/** Canonical primitive recognition (least-squares). V1: circles and axis-aligned ellipses. */
import type { Point } from "../engine/types";

function solve(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  const M = A.map((r, i) => [...r, b[i]!]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r]![c]!) > Math.abs(M[p]![c]!)) p = r;
    if (Math.abs(M[p]![c]!) < 1e-12) return null;
    [M[c], M[p]] = [M[p]!, M[c]!];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r]![c]! / M[c]![c]!;
      for (let k = c; k <= n; k++) M[r]![k]! -= f * M[c]![k]!;
    }
  }
  return M.map((r, i) => r[n]! / r[i]!);
}

function lsq(rows: number[][], rhs: number[]) {
  const n = rows[0]!.length;
  const A = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const b = new Array<number>(n).fill(0);
  rows.forEach((r, k) => {
    for (let i = 0; i < n; i++) {
      b[i]! += r[i]! * rhs[k]!;
      for (let j = 0; j < n; j++) A[i]![j]! += r[i]! * r[j]!;
    }
  });
  return solve(A, b);
}

export interface Primitive { kind: "circle" | "ellipse"; cx: number; cy: number; rx: number; ry: number }

export function detectPrimitive(pts: Point[], rmsTol: number, maxTol: number): Primitive | null {
  if (pts.length < 16) return null;
  // centre coordinates for numeric stability
  let mx = 0, my = 0;
  pts.forEach((p) => { mx += p.x; my += p.y; });
  mx /= pts.length; my /= pts.length;
  const q = pts.map((p) => ({ x: p.x - mx, y: p.y - my }));

  // Kåsa circle: x²+y² + Dx + Ey + F = 0
  const c = lsq(q.map((p) => [p.x, p.y, 1]), q.map((p) => -(p.x * p.x + p.y * p.y)));
  if (c) {
    const cx = -c[0]! / 2, cy = -c[1]! / 2, r = Math.sqrt(cx * cx + cy * cy - c[2]!);
    if (r > 3 && isFinite(r)) {
      const res = q.map((p) => Math.abs(Math.hypot(p.x - cx, p.y - cy) - r));
      if (ok(res, rmsTol, maxTol)) return { kind: "circle", cx: cx + mx, cy: cy + my, rx: r, ry: r };
    }
  }
  // Axis-aligned ellipse: Ax² + Cy² + Dx + Ey = 1
  const e = lsq(q.map((p) => [p.x * p.x, p.y * p.y, p.x, p.y]), q.map(() => 1));
  if (e && e[0]! > 0 && e[1]! > 0) {
    const [A, C, D, E] = e as [number, number, number, number];
    const cx = -D / (2 * A), cy = -E / (2 * C);
    const G = 1 + (D * D) / (4 * A) + (E * E) / (4 * C);
    const rx = Math.sqrt(G / A), ry = Math.sqrt(G / C);
    if (rx > 3 && ry > 3 && isFinite(rx) && isFinite(ry)) {
      const m = Math.min(rx, ry);
      const res = q.map((p) => Math.abs(Math.hypot((p.x - cx) / rx, (p.y - cy) / ry) - 1) * m);
      if (ok(res, rmsTol, maxTol)) return { kind: "ellipse", cx: cx + mx, cy: cy + my, rx, ry };
    }
  }
  return null;
}

function ok(res: number[], rmsTol: number, maxTol: number) {
  let s = 0, m = 0;
  for (const r of res) { s += r * r; if (r > m) m = r; }
  return Math.sqrt(s / res.length) <= rmsTol && m <= maxTol;
}
