import type { Point, VectorizationResult } from "../engine/types";

export interface SerializeOptions {
  /** null = full precision (6 decimals). */
  precision: number | null;
  stripZeros: boolean;
  relative: boolean;
  merge: boolean;
  comment?: string;
}

function fmt(n: number, o: SerializeOptions) {
  const p = o.precision ?? 6;
  const f = 10 ** p;
  let v = Math.round(n * f) / f;
  if (Object.is(v, -0)) v = 0;
  let s = String(v);
  if (o.stripZeros) s = s.replace(/^(-?)0\./, "$1.");
  return s;
}

function join(nums: string[]) {
  let out = "";
  nums.forEach((s, i) => { out += i === 0 || s.startsWith("-") ? s : " " + s; });
  return out;
}

function shortHex(h: string) {
  return /^#([0-9a-f])\1([0-9a-f])\2([0-9a-f])\3$/i.test(h) ? `#${h[1]}${h[3]}${h[5]}` : h;
}

export function pathData(subpaths: VectorizationResult["paths"][number]["subpaths"], o: SerializeOptions): string {
  const p = o.precision ?? 6;
  const f = 10 ** p;
  const r = (v: number) => Math.round(v * f) / f;
  const R = (pt: Point): Point => ({ x: r(pt.x), y: r(pt.y) });
  let d = "";
  let cur: Point = { x: 0, y: 0 };
  let first = true;
  const n = (v: number) => fmt(v, o);
  for (const sp of subpaths) {
    const s = R(sp.start);
    if (o.relative && !first) d += "m" + join([n(s.x - cur.x), n(s.y - cur.y)]);
    else d += "M" + join([n(s.x), n(s.y)]);
    first = false;
    cur = s;
    for (const seg of sp.segments) {
      const to = R(seg.to);
      if (seg.type === "L") {
        const dx = to.x - cur.x, dy = to.y - cur.y;
        if (o.relative) {
          if (Math.abs(dy) < 1e-9) d += "h" + n(dx);
          else if (Math.abs(dx) < 1e-9) d += "v" + n(dy);
          else d += "l" + join([n(dx), n(dy)]);
        } else d += "L" + join([n(to.x), n(to.y)]);
      } else if (seg.type === "C") {
        const c1 = R(seg.c1), c2 = R(seg.c2);
        d += o.relative
          ? "c" + join([n(c1.x - cur.x), n(c1.y - cur.y), n(c2.x - cur.x), n(c2.y - cur.y), n(to.x - cur.x), n(to.y - cur.y)])
          : "C" + join([n(c1.x), n(c1.y), n(c2.x), n(c2.y), n(to.x), n(to.y)]);
      } else {
        const head = [n(seg.rx), n(seg.ry), "0", String(seg.largeArc), String(seg.sweep)];
        d += o.relative
          ? "a" + join([...head, n(to.x - cur.x), n(to.y - cur.y)])
          : "A" + join([...head, n(to.x), n(to.y)]);
      }
      cur = to;
    }
    d += o.relative ? "z" : "Z";
    cur = s;
  }
  return d;
}

export function buildSvg(result: VectorizationResult, o: SerializeOptions): string {
  const groups: { fill: string; subpaths: VectorizationResult["paths"][number]["subpaths"] }[] = [];
  for (const p of result.paths) {
    const last = groups[groups.length - 1];
    if (o.merge && last && last.fill === p.fill) last.subpaths = [...last.subpaths, ...p.subpaths];
    else groups.push({ fill: p.fill, subpaths: p.subpaths });
  }
  const fill = (h: string) => (o.stripZeros ? shortHex(h) : h);
  const body = groups
    .filter((g) => g.subpaths.length)
    .map((g) => (o.stripZeros
      ? `<path fill="${fill(g.fill)}" d="${pathData(g.subpaths, o)}"/>`
      : `<path fill="${fill(g.fill)}" fill-rule="evenodd" d="${pathData(g.subpaths, o)}"/>`))
    .join(o.stripZeros ? "" : "\n  ");
  const root = `<svg xmlns="http://www.w3.org/2000/svg" width="${result.sourceWidth}" height="${result.sourceHeight}" viewBox="0 0 ${result.width} ${result.height}"${o.stripZeros ? ' fill-rule="evenodd"' : ""}>`;
  const comment = o.comment ? `<!-- ${o.comment} -->\n` : "";
  return o.stripZeros ? `${root}${body}</svg>` : `${comment}${root}\n  ${body}\n</svg>\n`;
}
