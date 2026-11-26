import type { Point } from "../engine/types";
export const sub = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y });
export const add = (a: Point, b: Point): Point => ({ x: a.x + b.x, y: a.y + b.y });
export const scale = (a: Point, s: number): Point => ({ x: a.x * s, y: a.y * s });
export const dot = (a: Point, b: Point) => a.x * b.x + a.y * b.y;
export const len = (a: Point) => Math.hypot(a.x, a.y);
export const norm = (a: Point): Point => {
  const l = len(a) || 1;
  return { x: a.x / l, y: a.y / l };
};
/** Distance from p to segment ab. */
export function segDist(p: Point, a: Point, b: Point) {
  const ab = sub(b, a);
  const l2 = dot(ab, ab);
  if (l2 === 0) return len(sub(p, a));
  const t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / l2));
  return len(sub(p, add(a, scale(ab, t))));
}
/** Interior angle (deg) at b formed by a-b-c. 180 = straight. */
export function interiorAngle(a: Point, b: Point, c: Point) {
  const u = norm(sub(a, b)), v = norm(sub(c, b));
  return (Math.acos(Math.max(-1, Math.min(1, dot(u, v)))) * 180) / Math.PI;
}
