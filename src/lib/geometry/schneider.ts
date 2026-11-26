/** Philip J. Schneider, "An Algorithm for Automatically Fitting Digitized Curves" (Graphics Gems, 1990). */
import type { Point } from "../engine/types";
import { add, dot, len, norm, scale, sub } from "./vec";

export interface Cubic { p0: Point; c1: Point; c2: Point; p3: Point }

const bez = (b: Cubic, t: number): Point => {
  const mt = 1 - t;
  const a = mt * mt * mt, c = 3 * mt * mt * t, d = 3 * mt * t * t, e = t * t * t;
  return { x: a * b.p0.x + c * b.c1.x + d * b.c2.x + e * b.p3.x, y: a * b.p0.y + c * b.c1.y + d * b.c2.y + e * b.p3.y };
};
const bez1 = (b: Cubic, t: number): Point => {
  const mt = 1 - t;
  return add(add(scale(sub(b.c1, b.p0), 3 * mt * mt), scale(sub(b.c2, b.c1), 6 * mt * t)), scale(sub(b.p3, b.c2), 3 * t * t));
};
const bez2 = (b: Cubic, t: number): Point =>
  add(scale(add(sub(b.c2, scale(b.c1, 2)), b.p0), 6 * (1 - t)), scale(add(sub(b.p3, scale(b.c2, 2)), b.c1), 6 * t));

export function fitCubics(pts: Point[], t1: Point, t2: Point, maxError: number): Cubic[] {
  const out: Cubic[] = [];
  if (pts.length >= 2) fit(pts, 0, pts.length - 1, t1, t2, maxError * maxError, out, 0);
  return out;
}

function fit(d: Point[], first: number, last: number, t1: Point, t2: Point, err: number, out: Cubic[], depth: number) {
  const n = last - first + 1;
  if (n === 2) {
    const dist = len(sub(d[last]!, d[first]!)) / 3;
    out.push({ p0: d[first]!, c1: add(d[first]!, scale(t1, dist)), c2: add(d[last]!, scale(t2, dist)), p3: d[last]! });
    return;
  }
  let u = chord(d, first, last);
  let b = generate(d, first, last, u, t1, t2);
  let [maxE, split] = maxError(d, first, last, b, u);
  if (maxE < err) { out.push(b); return; }
  if (maxE < err * 4) {
    for (let i = 0; i < 4; i++) {
      u = u.map((t, k) => newton(b, d[first + k]!, t));
      b = generate(d, first, last, u, t1, t2);
      [maxE, split] = maxError(d, first, last, b, u);
      if (maxE < err) { out.push(b); return; }
    }
  }
  if (depth > 32) { out.push(b); return; }
  const tc = norm(sub(d[split - 1]!, d[split + 1]!));
  fit(d, first, split, t1, tc, err, out, depth + 1);
  fit(d, split, last, scale(tc, -1), t2, err, out, depth + 1);
}

function chord(d: Point[], first: number, last: number): number[] {
  const u = [0];
  for (let i = first + 1; i <= last; i++) u.push(u[u.length - 1]! + len(sub(d[i]!, d[i - 1]!)));
  const total = u[u.length - 1]! || 1;
  return u.map((v) => v / total);
}

function generate(d: Point[], first: number, last: number, u: number[], t1: Point, t2: Point): Cubic {
  const p0 = d[first]!, p3 = d[last]!;
  let C00 = 0, C01 = 0, C11 = 0, X0 = 0, X1 = 0;
  for (let i = 0; i < u.length; i++) {
    const t = u[i]!, mt = 1 - t;
    const b0 = mt * mt * mt, b1 = 3 * t * mt * mt, b2 = 3 * t * t * mt, b3 = t * t * t;
    const A1 = scale(t1, b1), A2 = scale(t2, b2);
    C00 += dot(A1, A1); C01 += dot(A1, A2); C11 += dot(A2, A2);
    const tmp = sub(d[first + i]!, add(scale(p0, b0 + b1), scale(p3, b2 + b3)));
    X0 += dot(A1, tmp); X1 += dot(A2, tmp);
  }
  const det = C00 * C11 - C01 * C01;
  let aL = det === 0 ? 0 : (X0 * C11 - X1 * C01) / det;
  let aR = det === 0 ? 0 : (C00 * X1 - C01 * X0) / det;
  const segLen = len(sub(p3, p0));
  if (aL < 1e-6 * segLen || aR < 1e-6 * segLen || aL > segLen * 2 || aR > segLen * 2) aL = aR = segLen / 3;
  return { p0, c1: add(p0, scale(t1, aL)), c2: add(p3, scale(t2, aR)), p3 };
}

function newton(b: Cubic, p: Point, t: number) {
  const d = sub(bez(b, t), p), q1 = bez1(b, t), q2 = bez2(b, t);
  const den = dot(q1, q1) + dot(d, q2);
  if (Math.abs(den) < 1e-12) return t;
  return Math.max(0, Math.min(1, t - dot(d, q1) / den));
}

function maxError(d: Point[], first: number, last: number, b: Cubic, u: number[]): [number, number] {
  let max = 0, split = Math.floor((last - first + 1) / 2) + first;
  for (let i = first + 1; i < last; i++) {
    const v = sub(bez(b, u[i - first]!), d[i]!);
    const e = dot(v, v);
    if (e >= max) { max = e; split = i; }
  }
  split = Math.min(last - 1, Math.max(first + 1, split));
  return [max, split];
}
